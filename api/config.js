/**
 * /api/config : 관리자만 설정을 읽고 바꾼다.
 * API 키는 받지도 저장하지도 돌려주지도 않는다. 넣었는지 여부만 알려 준다.
 */
import { kv } from '@vercel/kv'
import { nodeHandler, json } from './_lib/http.js'
import { requireOrigin, requireRole } from './_lib/security.js'
import { hasLegacySettings, keyStatus, loadSettings, saveSettings } from './_lib/settings.js'

export const createHandler = ({ env = process.env, store = kv } = {}) =>
    nodeHandler('config', { methods: ['GET', 'POST'], maxBytes: 300_000 }, async request => {
        await requireRole(request, env, ['admin'])

        if (request.method === 'GET') {
            return json(200, {
                settings: await loadSettings(store),
                keys: keyStatus(env),
                legacyStored: await hasLegacySettings(store),
            })
        }

        requireOrigin(request, env)
        const body = await request.json()
        const settings = await saveSettings(body?.settings, store)
        return json(200, { settings, keys: keyStatus(env), legacyStored: false })
    })

export default createHandler()
