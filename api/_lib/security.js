/**
 * 환경변수 확인, 비밀번호 비교, 역할별 토큰
 *
 * 필요한 환경변수가 없거나 짧으면 열지 않고 닫는다.
 */
import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { signToken, verifyToken, extractBearerToken } from './auth.js'
import { isAllowedOrigin, defaultAllowlist } from './origin.js'
import { HttpError } from './http.js'

export const ROLES = {
    student: { secretName: 'SECRET_API_PIN', minLength: 6, ttlSec: 4 * 60 * 60 },
    admin: { secretName: 'ADMIN_PASSWORD', minLength: 10, ttlSec: 60 * 60 },
}
const MIN_JWT_SECRET = 32

const closed = () => new HttpError(503, 'not_configured', '서비스 설정이 끝나지 않아 닫혀 있습니다. 선생님께 알려 주세요.')

/** 비어 있거나 짧은 보안 환경변수 이름 목록 */
export function missingSecrets(env) {
    const missing = []
    if ((env.JWT_SECRET || '').length < MIN_JWT_SECRET) missing.push('JWT_SECRET')
    for (const { secretName, minLength } of Object.values(ROLES)) {
        if ((env[secretName] || '').length < minLength) missing.push(secretName)
    }
    // 학생에게 알려 주는 PIN으로 관리자 화면이 열리면 안 된다.
    if (env.ADMIN_PASSWORD && env.ADMIN_PASSWORD === env.SECRET_API_PIN) missing.push('ADMIN_PASSWORD')
    return [...new Set(missing)]
}

function roleSecret(env, role) {
    const { secretName, minLength } = ROLES[role]
    const secret = env[secretName] || ''
    if (secret.length < minLength || missingSecrets(env).length > 0) throw closed()
    return secret
}

/** 길이가 달라도 같은 시간이 걸리도록 해시끼리 비교한다. */
export function safeEqual(a, b) {
    const digest = value => createHash('sha256').update(String(value)).digest()
    return timingSafeEqual(digest(a), digest(b))
}

/** 역할과 현재 PIN(비밀번호)을 서명 키에 섞는다. PIN을 바꾸면 예전 토큰이 바로 못 쓰게 된다. */
function signingKey(env, role) {
    const secret = roleSecret(env, role) // 설정이 비어 있으면 여기서 닫힌다
    return createHmac('sha256', env.JWT_SECRET).update(`${role}:${secret}`).digest('hex')
}

export function checkPassword(env, role, given) {
    const secret = roleSecret(env, role)
    return typeof given === 'string' && given.length <= 200 && safeEqual(given, secret)
}

export async function issueToken(env, role) {
    const { ttlSec } = ROLES[role]
    const token = await signToken({ role, jti: randomUUID() }, signingKey(env, role), ttlSec)
    return { token, expiresAt: Math.floor(Date.now() / 1000) + ttlSec }
}

/** 허용한 역할의 토큰이 아니면 401 */
export async function requireRole(request, env, roles) {
    const token = extractBearerToken({ headers: { get: request.header } })
    const needs = roles.map(role => signingKey(env, role))
    if (token) {
        for (const [i, role] of roles.entries()) {
            try {
                const claims = await verifyToken(token, needs[i])
                if (claims.role === role) return claims
            } catch {
                // 다음 역할로 확인
            }
        }
    }
    throw new HttpError(401, 'auth', roles.includes('student')
        ? 'PIN을 입력해 주세요. 입력했다면 시간이 지나 다시 필요합니다.'
        : '관리자 로그인이 필요합니다.')
}

export function requireOrigin(request, env) {
    if (!isAllowedOrigin(request.header('origin'), defaultAllowlist(env))) {
        throw new HttpError(403, 'origin', '허용되지 않은 주소에서 온 요청입니다.')
    }
}

/** 횟수 제한에만 쓰는 접속 주소 표시. 원래 주소는 저장하지 않는다. */
export function hashIp(env, ip) {
    return createHmac('sha256', env.JWT_SECRET || '').update(`ip:${ip}`).digest('hex').slice(0, 24)
}
