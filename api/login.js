/**
 * POST /api/login : PIN(학생) 또는 관리자 비밀번호를 확인하고 시간 제한 토큰을 준다.
 * 틀린 횟수만 세어 제한한다.
 */
import { kv } from '@vercel/kv'
import { nodeHandler, json, HttpError } from './_lib/http.js'
import { ROLES, checkPassword, hashIp, issueToken, requireOrigin } from './_lib/security.js'
import { enforceRateLimit, refundRateLimit } from './_lib/rateLimit.js'

// 학생들은 학교 주소 하나를 함께 쓰므로 PIN은 넉넉히, 관리자는 좁게 둔다.
export const LOGIN_LIMITS = {
    student: { perIp: 30, all: 1_000, windowSec: 10 * 60 },
    admin: { perIp: 5, all: 100, windowSec: 15 * 60 },
}

export const createHandler = ({ env = process.env, store = kv } = {}) =>
    nodeHandler('login', { methods: ['POST'], maxBytes: 2_000 }, async request => {
        requireOrigin(request, env)
        const body = await request.json()
        const role = body?.role
        if (typeof role !== 'string' || !Object.hasOwn(ROLES, role)) {
            throw new HttpError(400, 'bad_request', '요청 형식이 올바르지 않습니다.')
        }

        // 설정이 비어 있으면 여기서 503으로 닫힌다.
        const matched = checkPassword(env, role, body.password)

        const { perIp, all, windowSec } = LOGIN_LIMITS[role]
        const keys = [[`rl:login:${role}:${hashIp(env, request.ip)}`, perIp], [`rl:login:${role}:all`, all]]
        for (const [key, limit] of keys) {
            await enforceRateLimit(store, key, limit, windowSec,
                `여러 번 틀려 잠시 막았습니다. ${windowSec / 60}분 뒤에 다시 해 주세요.`)
        }
        if (!matched) {
            throw new HttpError(403, 'wrong', role === 'admin' ? '비밀번호가 맞지 않습니다.' : 'PIN이 맞지 않습니다. 선생님께 확인해 주세요.')
        }
        for (const [key] of keys) await refundRateLimit(store, key)

        return json(200, await issueToken(env, role))
    })

export default createHandler()
