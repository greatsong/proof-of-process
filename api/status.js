/** GET /api/status : 누구나 볼 수 있는 값만 돌려준다(열림 여부, AI 이름, 루브릭). */
import { kv } from '@vercel/kv'
import { nodeHandler, json } from './_lib/http.js'
import { loadSettings, publicStatus } from './_lib/settings.js'

export const createHandler = ({ env = process.env, store = kv } = {}) =>
    nodeHandler('status', { methods: ['GET'] }, async () =>
        json(200, publicStatus(await loadSettings(store), env)))

export default createHandler()
