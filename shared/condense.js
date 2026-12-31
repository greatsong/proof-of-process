/**
 * 긴 대화를 줄이는 모듈
 *
 * 앞이나 뒤를 통째로 자르지 않는다. 학생 말은 되도록 그대로 두고,
 * 긴 AI 답의 가운데를 줄여 처음부터 끝까지 흐름이 남게 한다.
 */

export const DEFAULT_BUDGET = 80_000
const MIN_KEEP = 160

const omitted = n => `\n[… ${n.toLocaleString('ko-KR')}자 줄임 …]\n`

/** 앞 60%, 뒤 40%를 남긴다. */
export function shorten(text, limit) {
    if (text.length <= limit) return text
    const keep = Math.max(limit - 24, 20)
    const head = Math.ceil(keep * 0.6)
    const tail = keep - head
    return text.slice(0, head) + omitted(text.length - head - tail) + text.slice(text.length - tail)
}

/** 합이 budget 안에 들도록 한 덩이의 최대 길이를 정한다. 짧은 글은 그대로 남는다. */
function fitCap(lengths, budget) {
    const sorted = [...lengths].sort((a, b) => a - b)
    let remaining = budget
    for (let i = 0; i < sorted.length; i++) {
        const share = Math.floor(remaining / (sorted.length - i))
        if (sorted[i] > share) return Math.max(share, 0)
        remaining -= sorted[i]
    }
    return Infinity
}

/**
 * @param {Array<{role:string, content:string}>} turns
 * @returns {{ turns: Array, condensed: boolean, originalLength: number }}
 */
export function condenseTurns(turns, budget = DEFAULT_BUDGET) {
    const originalLength = turns.reduce((sum, t) => sum + t.content.length, 0)
    if (originalLength <= budget) return { turns, condensed: false, originalLength }

    const user = turns.filter(t => t.role === 'user')
    const ai = turns.filter(t => t.role !== 'user')
    const userTotal = user.reduce((sum, t) => sum + t.content.length, 0)

    // AI 답에 적어도 4분의 1은 남긴다. 학생 말이 무엇에 대한 반응인지 알아야 하기 때문이다.
    const aiReserve = Math.min(ai.reduce((sum, t) => sum + t.content.length, 0), Math.floor(budget / 4))
    const userBudget = Math.min(userTotal, budget - aiReserve)
    const userCap = fitCap(user.map(t => t.content.length), userBudget)
    const aiCap = fitCap(ai.map(t => t.content.length), budget - userBudget)

    const out = turns.map(t => ({
        ...t,
        content: shorten(t.content, Math.max(t.role === 'user' ? userCap : aiCap, MIN_KEEP)),
    }))
    return { turns: out, condensed: true, originalLength }
}

/** 학생 말과 AI 말을 나누지 못한 글은 고르게 나눈 토막마다 조금씩 줄인다. */
export function condenseText(text, budget = DEFAULT_BUDGET, pieces = 24) {
    if (text.length <= budget) return { text, condensed: false, originalLength: text.length }
    const size = Math.ceil(text.length / pieces)
    const cap = Math.floor(budget / pieces)
    const out = []
    for (let i = 0; i < text.length; i += size) out.push(shorten(text.slice(i, i + size), cap))
    return { text: out.join(''), condensed: true, originalLength: text.length }
}
