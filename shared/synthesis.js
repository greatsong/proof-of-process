/**
 * 같은 대화를 여러 번 평가한 결과를 하나로 모은다.
 *
 * 평균 대신 가운데값을 쓴다. 한 번 튄 점수에 끌려가지 않기 때문이다.
 * 글은 이어 붙이지 않고 가운데값과 가장 가까운 평가의 것을 고른다.
 */
import { calculateGrade } from './grade.js'

export function median(values) {
    const sorted = [...values].sort((a, b) => a - b)
    const mid = Math.floor(sorted.length / 2)
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

const keyOf = cs => cs.criterionId || cs.name
const unique = (lists, max) => [...new Set(lists.flat().filter(Boolean))].slice(0, max)
const majority = values => {
    const counts = new Map()
    for (const v of values) counts.set(v, (counts.get(v) || 0) + 1)
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0]
}

/** 항목별 점수와 가중치로 100점 환산 점수를 낸다. 모델이 낸 총점은 쓰지 않는다. */
export function weightedTotal(criteriaScores, rubric) {
    let sum = 0
    let weights = 0
    for (const criterion of rubric.criteria) {
        const cs = criteriaScores.find(c => c.criterionId === criterion.id)
        if (!cs) continue
        sum += (cs.score / cs.maxScore) * 100 * criterion.weight
        weights += criterion.weight
    }
    return weights > 0 ? Math.round(sum / weights) : 0
}

export function synthesizeKRunResults(results, rubric = null) {
    const scores = results.map(r => r.totalScore)

    const criteriaScores = (results[0]?.criteriaScores || []).map(first => {
        const same = results
            .map(r => (r.criteriaScores || []).find(cs => keyOf(cs) === keyOf(first)))
            .filter(Boolean)
        const score = Math.round(median(same.map(cs => cs.score)))
        const closest = [...same].sort((a, b) =>
            Math.abs(a.score - score) - Math.abs(b.score - score)
            || (b.quotes?.length || 0) - (a.quotes?.length || 0))[0]
        return {
            ...closest,
            score,
            percentage: Math.round((score / closest.maxScore) * 100),
            scoreRange: { min: Math.min(...same.map(cs => cs.score)), max: Math.max(...same.map(cs => cs.score)) },
        }
    })

    const totalScore = rubric ? weightedTotal(criteriaScores, rubric) : Math.round(median(scores))
    const closestRun = [...results].sort((a, b) =>
        Math.abs(a.totalScore - totalScore) - Math.abs(b.totalScore - totalScore))[0]

    return {
        ...closestRun,
        totalScore,
        grade: calculateGrade(totalScore),
        criteriaScores,
        characteristics: unique([closestRun.characteristics || [], ...results.map(r => r.characteristics || [])], 3),
        suggestions: unique([closestRun.suggestions || [], ...results.map(r => r.suggestions || [])], 4),
        conversationFlow: results.map(r => r.conversationFlow || '').sort((a, b) => b.length - a.length)[0] || '',
        interactionMode: majority(results.map(r => r.interactionMode).filter(Boolean)),
        needsCare: results.some(r => r.needsCare),
        evaluationMeta: {
            runs: results.length,
            scoreRange: { min: Math.min(...scores), max: Math.max(...scores) },
            variance: Math.max(...scores) - Math.min(...scores),
        },
    }
}
