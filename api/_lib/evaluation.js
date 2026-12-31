/**
 * 대화 한 편을 평가하는 순서
 *
 * 가리기 → 지시문 빼기 → 평가(1번 또는 3번) → 인용 확인 → 근거 없는 항목만 다시 묻기 → 가운데값
 */
import { randomBytes } from 'node:crypto'
import {
    SYSTEM_PROMPT, prepareChat, prepareReflection, buildEvaluationPrompt, buildEvaluationSchema,
    buildRecheckPrompt, buildRecheckSchema, mergeCounts,
} from '../../shared/prompt.js'
import { buildResult, findUnsupported, mergeRecheck, summarizeQuotes, ResultFormatError } from '../../shared/result.js'
import { synthesizeKRunResults } from '../../shared/synthesis.js'
import { AiError } from './ai.js'

// 함수 제한 시간 60초 안에 안내까지 돌려줄 수 있게 여유를 둔다.
export const TOTAL_MS = 55_000
const MIN_CALL_MS = 12_000

/** 남은 시간 안에서만 부르고, 잠깐의 오류일 때만 한 번 더 부른다. */
async function callWithRetry(ask, deadline, sleep) {
    for (let attempt = 0; ; attempt++) {
        const left = deadline - Date.now()
        if (left < 1_000) throw new AiError('ai_timeout')
        try {
            return await ask(left)
        } catch (error) {
            const retryable = error instanceof ResultFormatError || error?.retryable
            if (!retryable || attempt >= 1 || deadline - Date.now() < MIN_CALL_MS) {
                throw error instanceof ResultFormatError ? new AiError('bad_format') : error
            }
            if (error.code === 'ai_busy') await sleep(1_500)
        }
    }
}

export async function evaluateConversation({
    chatContent, reflection = '', names = [], rubric, runs = 1, ask,
    totalMs = TOTAL_MS, sleep = ms => new Promise(r => setTimeout(r, ms)),
}) {
    const deadline = Date.now() + totalMs
    const chat = prepareChat(chatContent, names)
    const note = prepareReflection(reflection, names)

    const prompt = buildEvaluationPrompt(chat, rubric, note.text, {
        boundary: `student_chat_${randomBytes(4).toString('hex')}`,
    })
    const schema = buildEvaluationSchema(rubric)

    const evaluateOnce = async () => {
        const { raw, result } = await callWithRetry(async timeoutMs => {
            const answer = await ask({ system: SYSTEM_PROMPT, prompt, schema, timeoutMs })
            return { raw: answer, result: buildResult(answer, rubric, chat) }
        }, deadline, sleep)

        const weak = findUnsupported(result)
        if (weak.length === 0 || deadline - Date.now() < MIN_CALL_MS) return result
        try {
            const recheck = await ask({
                system: SYSTEM_PROMPT,
                prompt: buildRecheckPrompt(prompt, rubric, weak),
                schema: buildRecheckSchema(rubric, weak),
                timeoutMs: deadline - Date.now(),
            })
            return buildResult(mergeRecheck(raw, recheck, weak), rubric, chat)
        } catch {
            // 다시 묻기에 실패하면 처음 결과에 '선생님 확인 필요' 표시를 남긴 채 돌려준다.
            return result
        }
    }

    const settled = await Promise.allSettled(Array.from({ length: runs }, evaluateOnce))
    const results = settled.filter(s => s.status === 'fulfilled').map(s => s.value)
    if (results.length === 0) throw settled[0].reason

    const result = synthesizeKRunResults(results, rubric)
    result.quoteSummary = summarizeQuotes(result)
    result.evaluationMeta.requestedRuns = runs

    return {
        result,
        masked: mergeCounts(chat.maskCounts, note.maskCounts),
        removedInstructions: chat.removedInstructions + note.removedInstructions,
    }
}
