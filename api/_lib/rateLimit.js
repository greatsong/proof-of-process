/**
 * 횟수 제한 (Vercel KV)
 *
 * 횟수를 셀 수 없으면 막는다. 제한이 풀린 채 열려 있으면
 * PIN을 끝없이 맞혀 보거나 AI 비용을 마음대로 쓸 수 있기 때문이다.
 */
import { kv } from '@vercel/kv'
import { HttpError } from './http.js'

/**
 * @returns {Promise<{allowed:boolean, remaining:number, resetAt:number, degraded?:boolean}>}
 */
export async function checkRateLimit(key, limit, windowSec, store = kv) {
    try {
        const count = await store.incr(key)
        if (count === 1) await store.expire(key, windowSec)
        // 만료 시각이 빠진 채 남은 카운터 때문에 영영 막히는 일을 막는다.
        else if (count > limit && store.ttl && await store.ttl(key) < 0) await store.expire(key, windowSec)

        return {
            allowed: count <= limit,
            remaining: Math.max(0, limit - count),
            resetAt: Math.floor(Date.now() / 1000) + windowSec,
        }
    } catch (error) {
        console.warn(`[rate-limit] ${error?.name || 'Error'}`)
        return { allowed: false, remaining: 0, resetAt: 0, degraded: true }
    }
}

export async function enforceRateLimit(store, key, limit, windowSec, message) {
    const result = await checkRateLimit(key, limit, windowSec, store)
    if (result.degraded) {
        throw new HttpError(503, 'store', '지금은 이용할 수 없습니다. 조금 뒤에 다시 해 주세요.')
    }
    if (!result.allowed) {
        throw new HttpError(429, 'rate_limit', message, { 'Retry-After': String(windowSec) })
    }
}

/** 성공한 시도는 세지 않는다. 한 학교가 주소 하나를 함께 써도 막히지 않게 하기 위해서다. */
export async function refundRateLimit(store, key) {
    try {
        // 그사이 기한이 지나 값이 0 이하면 기한 없는 값이 남지 않게 지운다.
        if (await store.decr(key) <= 0) await store.del(key)
    } catch {
        // 돌려놓지 못해도 정해진 시간이 지나면 풀린다.
    }
}
