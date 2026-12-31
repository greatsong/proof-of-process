/**
 * 모델의 답을 확인하고 화면에 쓸 결과로 바꾼다.
 */
import { locateStudentQuote, unquoteMissing } from './evidenceVerifier.js'
import { weightedTotal } from './synthesis.js'
import { maxScoreOf } from './rubric.js'

/** 형식이 맞지 않으면 0점을 만들어 내지 않고 오류로 알린다. */
export class ResultFormatError extends Error {
    constructor(message) {
        super(message)
        this.name = 'ResultFormatError'
        this.code = 'bad_format'
    }
}

const clean = (value, max = 800) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

/**
 * 점수를 내지 않은 까닭
 * unseen     볼 기회가 없었다
 * unverified 점수는 냈지만 학생 말에서 근거를 찾지 못했다
 * split      여러 번 평가한 점수가 크게 달랐다
 */
export const PENDING = { unseen: 'unseen', unverified: 'unverified', split: 'split' }

function buildCriterion(raw, criterion, chat) {
    const maxScore = maxScoreOf(criterion)
    if (!raw || !Number.isInteger(raw.score) || raw.score < 1 || raw.score > maxScore || !Array.isArray(raw.evidence)) {
        throw new ResultFormatError(`평가 항목 형식이 맞지 않음: ${criterion.id}`)
    }

    const quotes = []
    let dropped = 0
    for (const item of raw.evidence.slice(0, 5)) {
        const text = clean(item?.quote, 400)
        const hit = locateStudentQuote(text, item?.turn, chat)
        if (!hit.ok) dropped += 1
        else if (!quotes.some(q => q.text === text)) quotes.push({ turn: hit.turn, text })
    }

    const pending = raw.canJudge === false ? PENDING.unseen : quotes.length === 0 ? PENDING.unverified : null
    return {
        criterionId: criterion.id,
        name: criterion.name,
        score: pending ? null : raw.score,
        maxScore,
        percentage: pending ? null : Math.round((raw.score / maxScore) * 100),
        pending,
        quotes: pending ? [] : quotes.slice(0, 2),
        droppedQuotes: dropped,
        reason: pending === PENDING.unverified ? '' : unquoteMissing(clean(raw.reason), chat),
    }
}

const keyOf = index => `c${index + 1}`

/** 다시 물어 받은 항목을 앞선 답에 끼워 넣는다. */
export function mergeRecheck(raw, recheck, keys) {
    const criteria = { ...raw.criteria }
    for (const key of keys) if (recheck?.criteria?.[key]) criteria[key] = recheck.criteria[key]
    return { ...raw, criteria }
}

/** 점수를 냈는데 학생 말에서 근거를 찾지 못한 항목. 낮은 점수도 근거가 있어야 한다. */
export function findUnsupported(result) {
    return result.criteriaScores.flatMap((cs, i) => (cs.pending === PENDING.unverified ? [keyOf(i)] : []))
}

export function buildResult(raw, rubric, chat) {
    if (!raw || typeof raw !== 'object' || !raw.criteria) throw new ResultFormatError('평가 결과가 비어 있음')

    const criteriaScores = rubric.criteria.map((c, i) => buildCriterion(raw.criteria[keyOf(i)], c, chat))
    const said = clean(raw.strength?.quote, 400)
    const hit = locateStudentQuote(said, raw.strength?.turn, chat)

    const result = {
        totalScore: weightedTotal(criteriaScores, rubric),
        criteriaScores,
        // 근거로 든 말이 대화에 없으면 칭찬도 싣지 않는다.
        strength: hit.ok ? { quote: said, turn: hit.turn, text: unquoteMissing(clean(raw.strength.text, 300), chat) } : null,
        nextStep: unquoteMissing(clean(raw.nextStep, 400), chat),
        speakerUnknown: !chat.parsed,
        needsCare: raw.needsCare === true,
        ethicsCheck: null,
    }
    if (rubric.ethicsCheck) {
        const fail = raw.ethicsCheck?.result === 'fail'
        result.ethicsCheck = { result: fail ? 'fail' : 'pass', reason: fail ? clean(raw.ethicsCheck.reason) : '' }
    }
    return result
}

/** 화면에 보여 줄 근거 확인 요약 */
export function summarizeQuotes(result) {
    const shown = result.criteriaScores.reduce((n, cs) => n + cs.quotes.length, 0)
    const dropped = result.criteriaScores.reduce((n, cs) => n + cs.droppedQuotes, 0)
    return { shown, dropped, pending: result.criteriaScores.filter(cs => cs.pending).length }
}
