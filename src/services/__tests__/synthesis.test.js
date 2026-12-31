import { describe, it, expect } from 'vitest'
import { synthesizeKRunResults } from '../synthesis'

describe('synthesizeKRunResults', () => {
    const makeResult = (score, criteria = []) => ({
        totalScore: score,
        grade: 'B',
        criteriaScores: criteria,
        characteristics: [`특징-${score}`],
        qualitativeEvaluation: `평가-${score}`,
        conversationFlow: `흐름-${'x'.repeat(score)}`,
        suggestions: [`제안-${score}`],
    })

    it('결과 1개 → 그대로 반환 (평균 = 원본)', () => {
        const result = synthesizeKRunResults([makeResult(85)])
        expect(result.totalScore).toBe(85)
        expect(result.evaluationMeta.runs).toBe(1)
    })

    it('결과 3개 → 평균 점수 계산 정확성', () => {
        const results = [makeResult(80), makeResult(90), makeResult(85)]
        const result = synthesizeKRunResults(results)
        expect(result.totalScore).toBe(85) // (80+90+85)/3 = 85
    })

    it('scoreRange (min/max) 정확성', () => {
        const results = [makeResult(70), makeResult(90), makeResult(80)]
        const result = synthesizeKRunResults(results)
        expect(result.evaluationMeta.scoreRange.min).toBe(70)
        expect(result.evaluationMeta.scoreRange.max).toBe(90)
    })

    it('variance = max - min', () => {
        const results = [makeResult(70), makeResult(90)]
        const result = synthesizeKRunResults(results)
        expect(result.evaluationMeta.variance).toBe(20)
    })

    it('evaluationMeta.runs 카운트 정확성', () => {
        const results = [makeResult(80), makeResult(85), makeResult(90)]
        const result = synthesizeKRunResults(results)
        expect(result.evaluationMeta.runs).toBe(3)
    })

    it('grade: calculateGrade(avgScore) 적용 확인', () => {
        const results = [makeResult(95), makeResult(96)]
        const result = synthesizeKRunResults(results)
        // 평균 95.5 → 반올림 96 → A+
        expect(result.grade).toBe('A+')
    })

    it('criteriaScores 평균 계산 (소수점 반올림)', () => {
        const cs = (score) => [{ name: '질문', score, maxScore: 5 }]
        const results = [
            { ...makeResult(80), criteriaScores: cs(3) },
            { ...makeResult(85), criteriaScores: cs(4) },
            { ...makeResult(90), criteriaScores: cs(5) },
        ]
        const result = synthesizeKRunResults(results)
        expect(result.criteriaScores[0].score).toBe(4) // (3+4+5)/3 = 4
    })

    it('characteristics 중복 제거 (Set), 최대 5개', () => {
        const results = [
            { ...makeResult(80), characteristics: ['A', 'B', 'C'] },
            { ...makeResult(85), characteristics: ['B', 'C', 'D'] },
            { ...makeResult(90), characteristics: ['D', 'E', 'F'] },
        ]
        const result = synthesizeKRunResults(results)
        expect(result.characteristics.length).toBeLessThanOrEqual(5)
        expect(new Set(result.characteristics).size).toBe(result.characteristics.length)
    })

    it('suggestions 중복 제거, 최대 4개', () => {
        const results = [
            { ...makeResult(80), suggestions: ['S1', 'S2'] },
            { ...makeResult(85), suggestions: ['S2', 'S3'] },
            { ...makeResult(90), suggestions: ['S3', 'S4', 'S5'] },
        ]
        const result = synthesizeKRunResults(results)
        expect(result.suggestions.length).toBeLessThanOrEqual(4)
    })

    it('conversationFlow: 가장 긴 것 선택', () => {
        const results = [
            { ...makeResult(80), conversationFlow: 'a' },
            { ...makeResult(85), conversationFlow: 'abc' },
            { ...makeResult(90), conversationFlow: 'ab' },
        ]
        const result = synthesizeKRunResults(results)
        expect(result.conversationFlow).toBe('abc')
    })

    it('한 번만 튄 점수는 가운데값에 영향을 주지 않는다', () => {
        const cs = score => [{ criterionId: 'c1', name: '질문', score, maxScore: 5, quotes: [], droppedQuotes: 0 }]
        const rubric = { criteria: [{ id: 'c1', weight: 100 }] }
        const results = [4, 4, 1].map(n => ({ ...makeResult(n * 20), criteriaScores: cs(n) }))
        expect(synthesizeKRunResults(results, rubric).totalScore).toBe(80)
    })
})
