/**
 * POST /api/evaluate : 대화를 가리고 평가한다.
 * 대화, 덧붙인 설명, 이름, 평가 결과는 저장하지도 기록하지도 않는다.
 */
import { kv } from '@vercel/kv'
import { nodeHandler, json, HttpError } from './_lib/http.js'
import { hashIp, requireOrigin, requireRole } from './_lib/security.js'
import { enforceRateLimit } from './_lib/rateLimit.js'
import { apiKeyFor, loadSettings } from './_lib/settings.js'
import { validateEvaluateRequest } from './_lib/validation.js'
import { evaluateConversation } from './_lib/evaluation.js'
import { AiError, AI_MESSAGES, callModel } from './_lib/ai.js'

export const config = { maxDuration: 60 }

const HOUR = 60 * 60
export const EVALUATE_LIMITS = { perToken: 12, perIp: 300, perDay: 500 }

function dailyLimit(env) {
    const n = Number(env.DAILY_EVALUATION_LIMIT)
    return Number.isInteger(n) && n > 0 ? n : EVALUATE_LIMITS.perDay
}

const AI_STATUS = { ai_timeout: 504, ai_busy: 503, ai_key: 503, ai_refused: 422 }

export const createHandler = ({ env = process.env, store = kv, call = callModel } = {}) =>
    nodeHandler('evaluate', { methods: ['POST'], maxBytes: 1_600_000 }, async request => {
        requireOrigin(request, env)
        const claims = await requireRole(request, env, ['student', 'admin'])
        const settings = await loadSettings(store)

        const apiKey = apiKeyFor(env, settings.provider)
        if (!apiKey) throw new HttpError(503, 'not_configured', AI_MESSAGES.ai_key)

        const checked = validateEvaluateRequest(await request.json(), {
            rubrics: settings.rubrics,
            allowCustomRubric: claims.role === 'admin',
        })
        if (!checked.ok) throw new HttpError(checked.status, 'bad_request', checked.error)

        await enforceRateLimit(store, `rl:eval:token:${claims.jti}`, EVALUATE_LIMITS.perToken, HOUR,
            `한 시간에 ${EVALUATE_LIMITS.perToken}번까지 평가할 수 있습니다. 조금 뒤에 다시 해 주세요.`)
        await enforceRateLimit(store, `rl:eval:ip:${hashIp(env, request.ip)}`, EVALUATE_LIMITS.perIp, HOUR,
            '지금 평가가 많이 몰렸습니다. 조금 뒤에 다시 해 주세요.')
        await enforceRateLimit(store, `rl:eval:day:${new Date().toISOString().slice(0, 10)}`, dailyLimit(env), 24 * HOUR,
            '오늘 쓸 수 있는 평가 횟수를 모두 썼습니다. 내일 다시 해 주세요.')

        try {
            const outcome = await evaluateConversation({
                ...checked.data,
                runs: settings.evaluationRuns,
                ask: options => call({
                    provider: settings.provider,
                    model: settings.models[settings.provider],
                    apiKey,
                    ...options,
                }),
            })
            return json(200, outcome)
        } catch (error) {
            if (!(error instanceof AiError)) throw error
            console.warn(`[evaluate] ${error.code}`)
            throw new HttpError(AI_STATUS[error.code] ?? 502, error.code, AI_MESSAGES[error.code] ?? AI_MESSAGES.ai_request)
        }
    })

export default createHandler()
