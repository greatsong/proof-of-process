import { describe, it, expect } from 'vitest'
import { synthesizeKRunResults, weightedTotal } from '../synthesis'

const rubric = { criteria: [{ id: 'a', weight: 50 }, { id: 'b', weight: 50 }] }
const cs = (id, score, pending = 'unseen') => ({
    criterionId: id, name: id, maxScore: 5, score, percentage: score && score * 20,
    pending: score === null ? pending : null, quotes: score ? [{ turn: score, text: `${score}점 근거` }] : [], reason: `${score}점 까닭`, droppedQuotes: 0,
})
const run = (a, b, extra = {}) => {
    const criteriaScores = [cs('a', a), cs('b', b)]
    return { criteriaScores, totalScore: weightedTotal(criteriaScores, rubric), strength: null, nextStep: `${a}-${b}`, needsCare: false, ...extra }
}
const merged = (...runs) => synthesizeKRunResults(runs, rubric)

describe('합계', () => {
    it('항목 점수와 가중치로 낸다', () => expect(run(4, 5).totalScore).toBe(90))
    it('알 수 없는 항목이 하나라도 있으면 내지 않는다', () => expect(run(5, null).totalScore).toBeNull())
})

describe('여러 번 평가', () => {
    it('한 번만 튄 점수는 결과를 바꾸지 않는다', () => {
        const r = merged(run(4, 4), run(1, 4), run(4, 4))
        expect(r.criteriaScores[0].score).toBe(4)
        expect(r.totalScore).toBe(80)
        expect(r.evaluationMeta).toEqual({ runs: 3, scoreRange: { min: 50, max: 80 } })
    })

    it('점수, 근거, 까닭은 같은 평가의 것이다', () => {
        const [a] = merged(run(2, 4), run(4, 4), run(3, 4)).criteriaScores
        expect(a).toMatchObject({ score: 3, reason: '3점 까닭', quotes: [{ turn: 3, text: '3점 근거' }] })
    })

    it('1, 3, 5점처럼 뒷받침하는 평가가 없으면 점수를 내지 않는다', () => {
        const r = merged(run(1, 4), run(3, 4), run(5, 4))
        expect(r.criteriaScores[0]).toMatchObject({ score: null, pending: 'split', quotes: [], scoreRange: { min: 1, max: 5 } })
        expect(r.totalScore).toBeNull()
    })

    it('두 번만 성공했을 때 한 점 차이면 낮은 쪽, 두 점 넘게 다르면 내지 않는다', () => {
        expect(merged(run(3, 4), run(4, 4)).criteriaScores[0].score).toBe(3)
        expect(merged(run(2, 4), run(4, 4)).criteriaScores[0].pending).toBe('split')
    })

    it('절반 넘게 알 수 없음이면 알 수 없음이다', () => {
        expect(merged(run(null, 4), run(null, 4), run(5, 4)).criteriaScores[0]).toMatchObject({ score: null, pending: 'unseen' })
        expect(merged(run(null, 4), run(4, 4), run(4, 4)).criteriaScores[0].score).toBe(4)
    })

    it('다음 할 일은 고른 점수와 가장 가까운 평가의 것이고, 도움 표시는 한 번이라도 나오면 남긴다', () => {
        const r = merged(run(1, 1), run(4, 4), run(4, 5, { needsCare: true }))
        expect(r.nextStep).toBe('4-4')
        expect(r.needsCare).toBe(true)
    })
})
