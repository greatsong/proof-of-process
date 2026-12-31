/**
 * Origin 헤더 화이트리스트.
 * 봇/스크립트 트래픽 1차 차단용 (위조 가능하므로 단독으론 부족, 다른 인증과 결합).
 */

function normalize(origin) {
    if (typeof origin !== 'string' || origin === '') return null
    try {
        const u = new URL(origin)
        // pathname/search/hash 제거 + 소문자
        return `${u.protocol.toLowerCase()}//${u.host.toLowerCase()}`
    } catch {
        return null
    }
}

/**
 * @param {string|null|undefined} origin
 * @param {Array<string|RegExp>} allowlist
 * @returns {boolean}
 */
export function isAllowedOrigin(origin, allowlist) {
    const norm = normalize(origin)
    if (!norm) return false
    if (!Array.isArray(allowlist) || allowlist.length === 0) return false

    for (const entry of allowlist) {
        if (typeof entry === 'string') {
            const allowedNorm = normalize(entry)
            if (allowedNorm && allowedNorm === norm) return true
        } else if (entry instanceof RegExp) {
            if (entry.test(norm)) return true
        }
    }
    return false
}

/**
 * 허용 주소 목록
 * - 운영 주소와 이 계정의 미리보기 배포만 기본으로 연다.
 * - localhost는 Vercel 밖(내 컴퓨터)에서 돌 때만 연다.
 * - 다른 주소는 ALLOWED_ORIGINS에 쉼표로 적는다.
 */
export function defaultAllowlist(env = process.env) {
    const list = [
        'https://pro-of-ai.vercel.app',
        /^https:\/\/proofai-[a-z0-9-]+-greatsongs-projects\.vercel\.app$/,
    ]
    if (!env.VERCEL) list.push(/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/)
    const extra = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
    return [...list, ...extra]
}
