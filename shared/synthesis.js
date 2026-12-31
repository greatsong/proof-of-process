/**
 * 같은 대화를 여러 번 평가한 결과를 하나로 모은다.
 *
 * 평균 대신 가운데값을 쓴다. 한 번 튄 점수에 끌려가지 않기 때문이다.
 * 점수, 인용, 이유는 반드시 같은 평가의 것을 함께 쓴다. 3점에 2점짜리 설명이 붙지 않게 한다.
 */
const keyOf = cs => cs.criterionId || cs.name
const SPLIT = 2

/**
 * 항목별 점수와 가중치로 100점 환산 점수를 낸다. 모델이 낸 총점은 쓰지 않는다.
 * 점수를 내지 않은 항목이 하나라도 있으면 합계도 내지 않는다(null).
 */
export function weightedTotal(criteriaScores, rubric) {
    let sum = 0
    let weights = 0
    for (const criterion of rubric.criteria) {
        const cs = criteriaScores.find(c => c.criterionId === criterion.id)
        if (!cs || cs.score === null) return null
        sum += (cs.score / cs.maxScore) * 100 * criterion.weight
        weights += criterion.weight
    }
    return weights > 0 ? Math.round(sum / weights) : null
}

/** 한 항목에 대한 여러 평가 가운데 하나를 고른다. */
function pickCriterion(same) {
    const scored = same.filter(cs => cs.score !== null).sort((a, b) => a.score - b.score)
    // 절반 넘게 '알 수 없음'이면 알 수 없음으로 둔다.
    if (scored.length * 2 <= same.length) return { ...same.find(cs => cs.score === null) }

    const scoreRange = { min: scored[0].score, max: scored.at(-1).score }
    // 가운데 점수를 쓴다. 짝수면 낮은 쪽이다.
    const at = Math.floor((scored.length - 1) / 2)
    const agreed = scored.length === 1 || scored.some((cs, i) => i !== at && Math.abs(cs.score - scored[at].score) < SPLIT)
    // 1, 3, 5점처럼 서로 크게 갈려 뒷받침하는 평가가 없으면 어느 쪽도 고르지 않는다.
    if (!agreed) return { ...scored[at], score: null, percentage: null, pending: 'split', quotes: [], reason: '', scoreRange }
    return { ...scored[at], scoreRange }
}

export function synthesizeKRunResults(results, rubric) {
    const criteriaScores = results[0].criteriaScores.map(first =>
        pickCriterion(results.map(r => r.criteriaScores.find(cs => keyOf(cs) === keyOf(first))).filter(Boolean)))

    // 잘한 점과 다음 할 일은 고른 점수와 가장 가까운 평가의 것을 쓴다.
    const distance = r => r.criteriaScores.reduce((sum, cs, i) => {
        const score = criteriaScores[i].score
        return sum + (cs.score === score ? 0 : cs.score === null || score === null ? 1 : Math.abs(cs.score - score))
    }, 0)
    const closest = [...results].sort((a, b) => distance(a) - distance(b))[0]
    const totals = results.map(r => r.totalScore).filter(t => t !== null)

    return {
        ...closest,
        totalScore: weightedTotal(criteriaScores, rubric),
        criteriaScores,
        strength: closest.strength || results.find(r => r.strength)?.strength || null,
        needsCare: results.some(r => r.needsCare),
        evaluationMeta: {
            runs: results.length,
            scoreRange: totals.length > 0 ? { min: Math.min(...totals), max: Math.max(...totals) } : null,
        },
    }
}
