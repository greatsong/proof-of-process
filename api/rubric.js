/** POST /api/rubric : 관리자가 적은 주제로 루브릭 초안을 만든다. 저장은 관리자가 살펴본 뒤 따로 한다. */
import { kv } from '@vercel/kv'
import { nodeHandler, json, HttpError } from './_lib/http.js'
import { requireOrigin, requireRole } from './_lib/security.js'
import { enforceRateLimit } from './_lib/rateLimit.js'
import { apiKeyFor, loadSettings } from './_lib/settings.js'
import { AiError, AI_MESSAGES, callModel } from './_lib/ai.js'
import { RUBRIC_SYSTEM_PROMPT, RUBRIC_SCHEMA, buildRubricPrompt, toRubric } from '../shared/rubricDraft.js'

export const config = { maxDuration: 60 }
const MAX_TOPIC_LEN = 500

export const createHandler = ({ env = process.env, store = kv, call = callModel } = {}) =>
    nodeHandler('rubric', { methods: ['POST'], maxBytes: 5_000 }, async request => {
        requireOrigin(request, env)
        await requireRole(request, env, ['admin'])

        const body = await request.json()
        const topic = typeof body?.topic === 'string' ? body.topic.trim() : ''
        if (!topic || topic.length > MAX_TOPIC_LEN) {
            throw new HttpError(400, 'bad_request', `주제를 ${MAX_TOPIC_LEN}자 안으로 적어 주세요.`)
        }

        const settings = await loadSettings(store)
        const apiKey = apiKeyFor(env, settings.provider)
        if (!apiKey) throw new HttpError(503, 'not_configured', AI_MESSAGES.ai_key)
        await enforceRateLimit(store, 'rl:rubric', 20, 60 * 60, '한 시간에 20번까지 만들 수 있습니다.')

        try {
            const draft = await call({
                provider: settings.provider,
                model: settings.models[settings.provider],
                apiKey,
                system: RUBRIC_SYSTEM_PROMPT,
                prompt: buildRubricPrompt(topic),
                schema: RUBRIC_SCHEMA,
                timeoutMs: 50_000,
            })
            const checked = toRubric(draft)
            if (!checked.ok) throw new AiError('bad_format')
            return json(200, { rubric: checked.rubric })
        } catch (error) {
            if (!(error instanceof AiError)) throw error
            console.warn(`[rubric] ${error.code}`)
            throw new HttpError(502, error.code, error.code === 'bad_format'
                ? '루브릭 초안을 제대로 받지 못했습니다. 다시 해 주세요.'
                : AI_MESSAGES[error.code])
        }
    })

export default createHandler()
