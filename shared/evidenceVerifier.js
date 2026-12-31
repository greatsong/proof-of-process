/**
 * 인용 확인 모듈
 *
 * locateStudentQuote : 평가에 쓰는 엄격한 확인. 학생이 실제로 한 말에 그대로 있는지 본다.
 * verifyEvidence     : 「」 인용이 든 옛 형식 글의 확인 상태를 세는 함수. 고치기 전과 후를 잴 때 쓴다.
 */
import { looksLikeInstruction, REMOVED_MARK } from './instructions.js'

const MIN_QUOTE_CHARS = 4

/**
 * 띄어쓰기, 따옴표, 문장 끝 부호, 보이지 않는 글자를 빼고 비교한다.
 * 부등호, 등호, 음수, 소수점처럼 뜻을 바꾸는 기호는 남긴다('x<3'과 'x>3'은 다른 말이다).
 */
export function normalizeForMatch(text) {
    return String(text ?? '')
        .normalize('NFC')
        .toLowerCase()
        .replace(/(^|\n)\s*(?:[-*+•>]\s+)+/g, '$1')
        .replace(/\*{2,}/g, '')
        .replace(/[−–—]/g, '-')
        .replace(/!(?!=)|[.,](?!\d)|(?<!\d)[.,]/g, '')
        .replace(/[^\p{L}\p{N}<>=≤≥≠!+\-*/%^.,]+/gu, '')
}

/** 'ㅇㅋ', '더 길게'처럼 짧은 말은 낱말째로 있을 때만 있는 것으로 본다. */
function hasWords(text, short) {
    const words = String(text).split(/\s+/).map(normalizeForMatch).filter(Boolean)
    return words.some((_, i) => {
        let joined = ''
        for (let j = i; j < words.length && joined.length < short.length; j++) joined += words[j]
        return joined === short
    })
}

function containsQuote(text, quote) {
    const haystack = normalizeForMatch(text)
    // '앞부분 … 뒷부분'처럼 줄여 쓴 인용은 조각마다 순서대로 있어야 한다.
    const parts = String(quote ?? '').split(/…|\.{3,}/).map(normalizeForMatch).filter(Boolean)
    if (parts.length === 0) return false
    if (parts.length === 1 && parts[0].length < MIN_QUOTE_CHARS) return hasWords(text, parts[0])
    if (parts.some(p => p.length < MIN_QUOTE_CHARS)) return false

    let from = 0
    for (const part of parts) {
        const at = haystack.indexOf(part, from)
        if (at < 0) return false
        from = at + part.length
    }
    return true
}

/**
 * 인용이 학생 말에 그대로 있는지 확인하고 실제 턴 번호를 돌려준다.
 * @param {string} quote
 * @param {number} claimedTurn  모델이 말한 학생 턴 번호
 * @param {{ parsed: boolean, turns: Array<{role:string, content:string, no:number}>, text: string }} chat
 * @returns {{ ok: boolean, turn: number|null, reason?: 'instruction'|'ai'|'missing' }}
 */
export function locateStudentQuote(quote, claimedTurn, chat) {
    if (!quote || quote.includes(REMOVED_MARK) || looksLikeInstruction(quote)) {
        return { ok: false, turn: null, reason: 'instruction' }
    }
    if (!chat.parsed) {
        return containsQuote(chat.text, quote)
            ? { ok: true, turn: null }
            : { ok: false, turn: null, reason: 'missing' }
    }

    const hits = chat.turns
        .filter(t => t.role === 'user' && containsQuote(t.content, quote))
        .map(t => t.no)
    if (hits.length > 0) {
        return { ok: true, turn: hits.includes(claimedTurn) ? claimedTurn : hits[0] }
    }
    const inAi = chat.turns.some(t => t.role !== 'user' && containsQuote(t.content, quote))
    return { ok: false, turn: null, reason: inAi ? 'ai' : 'missing' }
}

/** 글에서 「」 인용문을 모두 꺼낸다. */
export function extractQuotes(evidenceText) {
    if (!evidenceText) return []
    return [...evidenceText.matchAll(/「([^」]+)」/g)].map(m => m[1])
}

/** 설명 글 속 「」 인용 가운데 대화에 없는 것은 인용 부호를 벗겨 근거처럼 보이지 않게 한다. */
export function unquoteMissing(text, chat) {
    const all = chat.parsed ? chat.turns.map(t => t.content).join('\n') : chat.text
    return String(text ?? '').replace(/「([^」]+)」/g, (m, q) => (containsQuote(all, q) ? m : q))
}

function similarity(quote, source) {
    const clean = t => t.replace(/\s+/g, ' ').replace(/[.,!?;:'""\-–—…·]/g, '').trim().toLowerCase()
    const nq = clean(quote)
    const ns = clean(source)
    if (!nq || !ns) return 0
    if (ns.includes(nq) || containsQuote(source, quote)) return 1

    const words = nq.split(' ').filter(w => w.length > 1)
    if (words.length === 0) return 0
    const hits = words.filter(w => ns.includes(w)).length
    // 낱말이 흩어져 있을 뿐 문장이 그대로 있지 않으면 '확인됨'으로 보지 않는다.
    return Math.min(hits / words.length, 0.84)
}

function verifyOneQuote(quote, chatContent) {
    const sim = similarity(quote, chatContent)
    const status = sim >= 0.85 ? 'verified' : sim >= 0.5 ? 'similar' : 'unverified'
    return { quote, status, similarity: sim }
}

export function verifyEvidence(evaluationResult, chatContent) {
    if (!evaluationResult?.criteriaScores || !chatContent) return evaluationResult

    const criteriaScores = evaluationResult.criteriaScores.map(cs => ({
        ...cs,
        evidenceVerification: extractQuotes(cs.evidence).map(q => verifyOneQuote(q, chatContent)),
    }))
    const all = criteriaScores.flatMap(cs => cs.evidenceVerification)
    const count = status => all.filter(v => v.status === status).length
    const verified = count('verified')
    const similar = count('similar')

    return {
        ...evaluationResult,
        criteriaScores,
        verificationSummary: {
            totalQuotes: all.length,
            verified,
            similar,
            unverified: count('unverified'),
            reliability: all.length > 0 ? Math.round(((verified + similar * 0.5) / all.length) * 100) : null,
        },
    }
}
