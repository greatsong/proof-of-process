/**
 * AI 호출 (서버에서만)
 *
 * 구조화된 출력을 써서 형식이 틀린 답을 줄이고, 그래도 어긋나면 오류로 알린다.
 * 오류에는 종류(code)만 담는다. 회사가 돌려준 글에는 대화 일부가 섞일 수 있어 옮기지 않는다.
 */
import Anthropic from '@anthropic-ai/sdk'

const MAX_TOKENS = 12_000

export class AiError extends Error {
    constructor(code, { retryable = false } = {}) {
        super(code)
        this.name = 'AiError'
        this.code = code
        this.retryable = retryable
    }
}

const RETRYABLE_STATUS = status => status === 408 || status === 409 || status >= 500

function statusError(status) {
    if (status === 401 || status === 403) return new AiError('ai_key')
    if (status === 429) return new AiError('ai_busy', { retryable: true })
    if (RETRYABLE_STATUS(status)) return new AiError('ai_busy', { retryable: true })
    return new AiError('ai_request')
}

function parseJson(text) {
    try {
        const data = JSON.parse(text)
        if (data && typeof data === 'object') return data
    } catch {
        // 아래에서 형식 오류로 알린다.
    }
    throw new AiError('bad_format', { retryable: true })
}

async function callClaude({ apiKey, model, system, prompt, schema, timeoutMs }) {
    // 다시 부르기는 남은 시간을 아는 쪽(evaluation.js)에서 정한다.
    const client = new Anthropic({ apiKey, timeout: timeoutMs, maxRetries: 0 })
    let response
    try {
        response = await client.messages.create({
            model,
            max_tokens: MAX_TOKENS,
            system,
            messages: [{ role: 'user', content: prompt }],
            output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
        })
    } catch (error) {
        if (error instanceof Anthropic.APIConnectionTimeoutError) throw new AiError('ai_timeout')
        if (error instanceof Anthropic.APIConnectionError) throw new AiError('ai_busy', { retryable: true })
        if (error instanceof Anthropic.APIError) throw statusError(error.status)
        throw new AiError('ai_request')
    }

    if (response.stop_reason === 'refusal') throw new AiError('ai_refused')
    if (response.stop_reason === 'max_tokens') throw new AiError('ai_too_long', { retryable: true })
    if (response.stop_reason !== 'end_turn') throw new AiError('bad_format', { retryable: true })
    return parseJson(response.content.filter(b => b.type === 'text').map(b => b.text).join(''))
}

async function callOpenAI({ apiKey, model, system, prompt, schema, timeoutMs }) {
    let response
    let data
    try {
        response = await fetch('https://api.openai.com/v1/responses', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
                model,
                store: false,
                max_output_tokens: MAX_TOKENS,
                input: [
                    { role: 'system', content: system },
                    { role: 'user', content: prompt },
                ],
                text: { format: { type: 'json_schema', name: 'result', schema, strict: true } },
            }),
            signal: AbortSignal.timeout(timeoutMs),
        })
        data = response.ok ? await response.json() : null
    } catch (error) {
        if (error?.name === 'TimeoutError' || error?.name === 'AbortError') throw new AiError('ai_timeout')
        throw new AiError('ai_busy', { retryable: true })
    }
    if (!response.ok) throw statusError(response.status)

    if (data.status === 'incomplete') throw new AiError('ai_too_long', { retryable: true })
    const parts = (data.output || []).filter(o => o.type === 'message').flatMap(o => o.content || [])
    if (parts.some(p => p.type === 'refusal')) throw new AiError('ai_refused')
    return parseJson(parts.filter(p => p.type === 'output_text').map(p => p.text).join(''))
}

const CALLERS = { claude: callClaude, openai: callOpenAI }

/** @returns {Promise<object>} schema에 맞는 JSON */
export function callModel({ provider, ...options }) {
    const call = CALLERS[provider]
    if (!call) throw new AiError('ai_request')
    return call(options)
}

export const AI_MESSAGES = {
    ai_key: 'AI 연결 설정에 문제가 있습니다. 선생님께 알려 주세요.',
    ai_busy: 'AI가 지금 바쁩니다. 1분쯤 뒤에 다시 해 주세요.',
    ai_timeout: '시간이 너무 오래 걸려 멈췄습니다. 다시 하거나, 대화가 길면 중요한 부분만 붙여 넣어 주세요.',
    ai_refused: 'AI가 이 대화를 평가하지 않았습니다. 선생님께 보여 주세요.',
    ai_too_long: '평가 글이 너무 길어져 끝내지 못했습니다. 다시 해 주세요.',
    bad_format: '평가 결과를 제대로 받지 못했습니다. 다시 해 주세요. 점수는 매기지 않았습니다.',
    ai_request: '평가를 요청하지 못했습니다. 선생님께 알려 주세요.',
}
