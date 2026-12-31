import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import EvaluationResult from '../evaluation/EvaluationResult'
import GrowthChart from '../evaluation/GrowthChart'

const cs = (id, over = {}) => ({ criterionId: id, name: `항목 ${id}`, score: 4, maxScore: 5, percentage: 80, pending: null, quotes: [{ turn: 2, text: '출처가 없으면 못 써' }], reason: '출처를 따졌어요.', droppedQuotes: 0, ...over })
const none = pending => ({ score: null, percentage: null, pending, quotes: [], reason: pending === 'unseen' ? '확인할 사실이 없었어요.' : '' })
const base = { totalScore: 80, criteriaScores: [cs('a'), cs('b')], strength: { turn: 2, quote: '출처가 없으면 못 써', text: '근거를 따졌어요.' }, nextStep: '기상청 자료에서 한 값만 찾아보세요.', needsCare: false, ethicsCheck: null, speakerUnknown: false, quoteSummary: { shown: 2, dropped: 0, pending: 0 } }
const show = over => render(<EvaluationResult result={{ ...base, ...over }} rubricName="기본" aiName="Claude" onReset={() => {}} />)

describe('결과 화면', () => {
    it('첫 화면에는 내 말과 할 일 하나를 보여 주고 점수는 접어 둔다', () => {
        show()
        expect(screen.getAllByText('출처가 없으면 못 써')[0]).toBeVisible()
        expect(screen.getByText(base.nextStep)).toBeVisible()
        expect(screen.getByText('점수와 근거 보기').closest('details')).not.toHaveAttribute('open')
        expect(screen.queryByText(/등급|A\+/)).toBeNull()
    })

    it('알 수 없는 항목이 있으면 합계 대신 까닭을 말한다', () => {
        show({ totalScore: null, criteriaScores: [cs('a'), cs('b', none('unseen')), cs('c', none('unverified'))] })
        const detail = within(screen.getByText('점수와 근거 보기').closest('details'))
        expect(detail.getByText(/알 수 없는 항목이 2개 있어 합계를 내지 않았어요/)).toBeInTheDocument()
        expect(detail.getByText('확인할 사실이 없었어요.')).toBeInTheDocument()
        expect(detail.getByText(/내 말에서 근거를 찾지 못해/)).toBeInTheDocument()
    })

    it('드러난 생각이 없거나 누가 한 말인지 모르면 그대로 알린다', () => {
        show({ strength: null, speakerUnknown: true })
        expect(screen.getByText(/내 생각이 드러난 말을 찾지 못했어요/)).toBeVisible()
        expect(screen.getByText(/자동으로 나누지 못했어요/)).toBeVisible()
    })
})

describe('점수 기록', () => {
    const entry = (rubricName, totalScore) => ({ id: `${rubricName}${totalScore}`, date: '2026-12-31', rubricName, totalScore, criteriaScores: [] })
    it('같은 기준으로 합계를 낸 기록만 센다', () => {
        render(<GrowthChart history={[entry('새 기준', 70), entry('새 기준', null), entry('옛 기준', 95)]} />)
        expect(screen.getByText('70점')).toBeInTheDocument()
        expect(screen.getByText('1회 평가')).toBeInTheDocument()
    })
    it('보여 줄 점수가 없으면 나오지 않는다', () => {
        const { container } = render(<GrowthChart history={[entry('새 기준', null)]} />)
        expect(container).toBeEmptyDOMElement()
    })
})
