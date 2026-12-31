/**
 * /api/evaluate 요청 검증. AI를 부르기 전에 걸러 비용이 새지 않게 한다.
 */
import { sanitizeRubric } from '../../shared/rubric.js'
import { parseNames } from '../../shared/privacy.js'
import { MIN_CHAT_LEN, MAX_CHAT_LEN, MAX_REFLECTION_LEN } from '../../shared/limits.js'

export { MIN_CHAT_LEN, MAX_CHAT_LEN, MAX_REFLECTION_LEN }

const fail = error => ({ ok: false, status: 400, error })

/**
 * @param {unknown} body
 * @param {{ rubrics: object[], allowCustomRubric: boolean }} context
 *   학생은 선생님이 올린 루브릭만 고를 수 있고, 관리자만 새 루브릭을 시험해 볼 수 있다.
 */
export function validateEvaluateRequest(body, { rubrics, allowCustomRubric = false }) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('요청 형식이 올바르지 않습니다.')

    const { chatContent, reflection = '', names = [], rubricId, rubric } = body
    if (typeof chatContent !== 'string' || chatContent.trim().length === 0) return fail('평가할 대화를 넣어 주세요.')
    if (chatContent.trim().length < MIN_CHAT_LEN) return fail(`대화가 너무 짧습니다. ${MIN_CHAT_LEN}자 이상 넣어 주세요.`)
    if (chatContent.length > MAX_CHAT_LEN) {
        return fail(`대화가 너무 깁니다. ${MAX_CHAT_LEN.toLocaleString('ko-KR')}자까지 넣을 수 있습니다.`)
    }
    if (typeof reflection !== 'string' || reflection.length > MAX_REFLECTION_LEN) {
        return fail(`덧붙인 설명은 ${MAX_REFLECTION_LEN.toLocaleString('ko-KR')}자까지 쓸 수 있습니다.`)
    }
    if (!Array.isArray(names) && typeof names !== 'string') return fail('가릴 이름 형식이 올바르지 않습니다.')

    let chosen
    if (rubric !== undefined) {
        if (!allowCustomRubric) return fail('선생님이 올린 루브릭만 쓸 수 있습니다.')
        const checked = sanitizeRubric(rubric)
        if (!checked.ok) return fail(checked.error)
        chosen = checked.rubric
    } else {
        chosen = rubrics.find(r => r.id === rubricId)
        if (!chosen) return fail('루브릭을 찾지 못했습니다. 화면을 새로 고친 뒤 다시 골라 주세요.')
    }

    return { ok: true, data: { chatContent, reflection, names: parseNames(names), rubric: chosen } }
}
