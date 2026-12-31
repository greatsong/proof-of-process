/**
 * 모델의 답을 확인하고 화면에 쓸 결과로 바꾼다.
 */
import { calculateGrade } from './grade.js'
import { locateStudentQuote, unquoteMissing } from './evidenceVerifier.js'
import { weightedTotal } from './synthesis.js'
import { maxScoreOf } from './rubric.js'
import { INTERACTION_MODES } from './prompt.js'

/** 형식이 맞지 않으면 0점을 만들어 내지 않고 오류로 알린다. */
export class ResultFormatError extends Error {
    constructor(message) {
        super(message)
        this.name = 'ResultFormatError'
        this.code = 'bad_format'
    }
}

const clean = (value, max = 800) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const cleanList = (value, max) => (Array.isArray(value) ? value.map(v => clean(v, 300)).filter(Boolean).slice(0, max) : [])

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

    const prose = value => unquoteMissing(clean(value), chat)
    return {
        criterionId: criterion.id,
        name: criterion.name,
        score: raw.score,
        maxScore,
        percentage: Math.round((raw.score / maxScore) * 100),
        quotes: quotes.slice(0, 3),
        droppedQuotes: dropped,
        needsTeacher: raw.score >= 3 && quotes.length === 0,
        evidence: prose(raw.reason),
        strengths: prose(raw.strengths),
        weaknesses: prose(raw.weaknesses),
        improvement: prose(raw.improvement),
        nextSteps: prose(raw.nextStep),
    }
}

const keyOf = index => `c${index + 1}`

/** 다시 물어 받은 항목을 앞선 답에 끼워 넣는다. */
export function mergeRecheck(raw, recheck, keys) {
    const criteria = { ...raw.criteria }
    for (const key of keys) if (recheck?.criteria?.[key]) criteria[key] = recheck.criteria[key]
    return { ...raw, criteria }
}

/** 점수는 있는데 학생 말에서 근거를 찾지 못한 항목 */
export function findUnsupported(result) {
    return result.criteriaScores.flatMap((cs, i) => (cs.needsTeacher ? [keyOf(i)] : []))
}

export function buildResult(raw, rubric, chat) {
    if (!raw || typeof raw !== 'object' || !raw.criteria) throw new ResultFormatError('평가 결과가 비어 있음')

    const criteriaScores = rubric.criteria.map((c, i) => buildCriterion(raw.criteria[keyOf(i)], c, chat))
    const totalScore = weightedTotal(criteriaScores, rubric)

    const result = {
        totalScore,
        grade: calculateGrade(totalScore),
        criteriaScores,
        characteristics: cleanList(raw.characteristics, 3),
        conversationFlow: unquoteMissing(clean(raw.conversationFlow), chat),
        interactionMode: INTERACTION_MODES.includes(raw.interactionMode) ? raw.interactionMode : null,
        qualitativeEvaluation: unquoteMissing(clean(raw.summary, 1500), chat),
        suggestions: cleanList(raw.suggestions, 4),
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
    return { shown, dropped, needsTeacher: result.criteriaScores.filter(cs => cs.needsTeacher).length }
}
