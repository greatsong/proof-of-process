/** GET /api/health : 열려 있는지만 알린다. 무엇이 비었는지는 알려 주지 않는다. */
import { kv } from '@vercel/kv'
import { nodeHandler, json } from './_lib/http.js'
import { loadSettings, publicStatus } from './_lib/settings.js'

export const createHandler = ({ env = process.env, store = kv } = {}) =>
    nodeHandler('health', { methods: ['GET'] }, async () => {
        const { open } = publicStatus(await loadSettings(store), env)
        return json(open ? 200 : 503, { status: open ? 'ok' : 'closed' })
    })

export default createHandler()
