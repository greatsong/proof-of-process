import { useState } from 'react'
import { Line } from 'react-chartjs-2'
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js'
import '../EvaluationResult.css'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)

const CRITERIA_COLORS = [
    '#e8590c', '#0ca678', '#f2a900', '#d6336c',
    '#1c9ad6', '#74b816', '#9c5cd4', '#8a5a2b'
]

function getTrendMessage(scores) {
    if (!scores || scores.length < 2) return null

    const latest = scores[scores.length - 1]
    const previous = scores[scores.length - 2]
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    const maxScore = Math.max(...scores)

    if (scores.length === 2) {
        if (latest > previous) return { message: '지난번보다 올랐어요.', type: 'positive' }
        if (latest < previous) return { message: '지난번보다 낮아요. 다음에 해 볼 것을 하나 골라 해 보세요.', type: 'neutral' }
        return { message: '점수가 비슷하게 이어지고 있어요.', type: 'neutral' }
    }

    const last3 = scores.slice(-3)
    const isConsistentlyImproving = last3.every((s, i) => i === 0 || s >= last3[i - 1])
    const isFlat = last3.every((s, i) => i === 0 || Math.abs(s - last3[i - 1]) <= 2)

    if (isConsistentlyImproving && !isFlat) {
        return { message: '꾸준히 오르고 있어요.', type: 'positive' }
    }
    if (latest === maxScore) {
        return { message: '지금까지 가운데 가장 높은 점수예요.', type: 'positive' }
    }
    if (latest > previous && !isConsistentlyImproving) {
        return { message: '지난번보다 올랐어요.', type: 'positive' }
    }
    if (isFlat) {
        return { message: '점수가 비슷하게 이어지고 있어요.', type: 'neutral' }
    }
    if (latest < previous && latest >= avg) {
        return { message: '지난번보다 낮지만 평균보다는 높아요.', type: 'neutral' }
    }
    if (latest < previous) {
        return { message: '지난번보다 낮아요. 다음에 해 볼 것을 하나 골라 해 보세요.', type: 'neutral' }
    }
    return null
}

/**
 * 항목별 성장 인사이트 생성
 */
function getCriteriaGrowthInsight(chronological) {
    if (chronological.length < 2) return null

    const first = chronological[0]
    const last = chronological[chronological.length - 1]

    if (!first.criteriaScores || !last.criteriaScores) return null

    // 가장 많이 성장한 항목과 가장 정체된 항목 찾기
    let bestGrowth = { name: '', delta: -Infinity }
    let worstGrowth = { name: '', delta: Infinity }

    last.criteriaScores.forEach(lastCs => {
        const firstCs = first.criteriaScores.find(c => c.name === lastCs.name)
        if (!firstCs || firstCs.score === null || lastCs.score === null) return
        const delta = (lastCs.score / lastCs.maxScore) - (firstCs.score / firstCs.maxScore)
        if (delta > bestGrowth.delta) bestGrowth = { name: lastCs.name, delta }
        if (delta < worstGrowth.delta) worstGrowth = { name: lastCs.name, delta }
    })

    if (bestGrowth.delta === -Infinity) return null

    const parts = []
    if (bestGrowth.delta > 0) {
        parts.push(`'${bestGrowth.name}' 항목이 가장 많이 올랐어요 (+${Math.round(bestGrowth.delta * 100)}%p)`)
    }
    if (worstGrowth.delta < 0) {
        parts.push(`'${worstGrowth.name}' 항목은 다시 살펴보세요`)
    } else if (worstGrowth.delta === 0 && bestGrowth.delta > 0) {
        parts.push(`'${worstGrowth.name}' 항목도 함께 해 보세요`)
    }

    return parts.length > 0 ? parts.join('. ') + '.' : null
}

function GrowthChart({ history, onClear }) {
    const [viewMode, setViewMode] = useState('total') // 'total' | 'criteria'

    // 기준이 다르면 점수를 나란히 놓을 수 없고, 합계를 내지 않은 기록에는 점수가 없다.
    const same = (history || []).filter(h => h.rubricName === history[0].rubricName && Number.isFinite(h.totalScore))
    if (same.length === 0) return null

    const chronological = [...same].reverse()

    const labels = chronological.map(h => {
        const d = new Date(h.date)
        return `${d.getMonth() + 1}/${d.getDate()}`
    })

    const scores = chronological.map(h => h.totalScore)

    // Stats
    const maxScore = Math.max(...scores)
    const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    const lastChange = scores.length >= 2
        ? scores[scores.length - 1] - scores[scores.length - 2]
        : 0

    const trendMessage = getTrendMessage(scores)

    // 항목별 데이터 추출
    const hasCriteriaData = chronological.some(h => h.criteriaScores && h.criteriaScores.length > 0)

    const criteriaNames = hasCriteriaData
        ? [...new Set(chronological.flatMap(h => (h.criteriaScores || []).map(c => c.name)))]
        : []

    // 종합 점수 차트 데이터
    const totalData = {
        labels,
        datasets: [{
            label: '종합 점수',
            data: scores,
            borderColor: '#e8590c',
            backgroundColor: 'rgba(232, 89, 12, 0.1)',
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointBackgroundColor: '#e8590c'
        }]
    }

    // 항목별 차트 데이터
    const criteriaData = {
        labels,
        datasets: criteriaNames.map((name, idx) => ({
            label: name,
            data: chronological.map(h => {
                const cs = (h.criteriaScores || []).find(c => c.name === name)
                return cs && cs.score !== null ? Math.round((cs.score / cs.maxScore) * 100) : null
            }),
            borderColor: CRITERIA_COLORS[idx % CRITERIA_COLORS.length],
            backgroundColor: 'transparent',
            tension: 0.3,
            pointRadius: 3,
            pointBackgroundColor: CRITERIA_COLORS[idx % CRITERIA_COLORS.length],
            borderWidth: 2,
            spanGaps: true
        }))
    }

    const totalOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                callbacks: {
                    title: (items) => chronological[items[0].dataIndex]?.rubricName,
                    label: (item) => `점수: ${item.raw}점`
                }
            }
        },
        scales: {
            y: { min: 0, max: 100, ticks: { stepSize: 20 } }
        }
    }

    const criteriaOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'bottom',
                labels: { boxWidth: 12, padding: 10, font: { size: 11 } }
            },
            tooltip: {
                callbacks: {
                    title: (items) => chronological[items[0].dataIndex]?.rubricName,
                    label: (item) => `${item.dataset.label}: ${item.raw}%`
                }
            }
        },
        scales: {
            y: { min: 0, max: 100, ticks: { stepSize: 20 }, title: { display: true, text: '달성률 (%)' } }
        }
    }

    const criteriaGrowthInsight = getCriteriaGrowthInsight(chronological)

    return (
        <div className="growth-chart card">
            <div className="growth-chart-header">
                <h3>내 점수 기록</h3>
                <div className="growth-chart-actions">
                    {hasCriteriaData && same.length >= 2 && (
                        <div className="view-toggle">
                            <button
                                className={`toggle-btn ${viewMode === 'total' ? 'active' : ''}`}
                                onClick={() => setViewMode('total')}
                            >
                                종합
                            </button>
                            <button
                                className={`toggle-btn ${viewMode === 'criteria' ? 'active' : ''}`}
                                onClick={() => setViewMode('criteria')}
                            >
                                항목별
                            </button>
                        </div>
                    )}
                    <span className="growth-count">{same.length}회 평가</span>
                    {onClear && (
                        <button onClick={onClear} className="btn btn-ghost btn-sm">
                            기록 삭제
                        </button>
                    )}
                </div>
            </div>

            {same.length === 1 ? (
                <div className="growth-single">
                    <p>첫 번째 평가: <strong>{same[0].totalScore}점</strong></p>
                    <p className="growth-hint">두 번 이상 평가하면 그래프로 볼 수 있어요. 이 기록은 이 브라우저에만 있어요.</p>
                </div>
            ) : (
                <>
                    <div className="growth-chart-container">
                        {viewMode === 'total'
                            ? <Line data={totalData} options={totalOptions} />
                            : <Line data={criteriaData} options={criteriaOptions} />
                        }
                    </div>
                    <div className="growth-stats">
                        <div className="growth-stat">
                            <span className="stat-label">최고점</span>
                            <span className="stat-value">{maxScore}점</span>
                        </div>
                        <div className="growth-stat">
                            <span className="stat-label">평균</span>
                            <span className="stat-value">{avgScore}점</span>
                        </div>
                        <div className="growth-stat">
                            <span className="stat-label">최근 변화</span>
                            <span className={`stat-value ${lastChange > 0 ? 'positive' : lastChange < 0 ? 'negative' : ''}`}>
                                {lastChange > 0 ? '+' : ''}{lastChange}점
                            </span>
                        </div>
                    </div>
                    {viewMode === 'total' && trendMessage && (
                        <div className={`growth-insight ${trendMessage.type}`}>
                            <p className="insight-text">{trendMessage.message}</p>
                        </div>
                    )}
                    {viewMode === 'criteria' && criteriaGrowthInsight && (
                        <div className="growth-insight positive">
                            <p className="insight-text">{criteriaGrowthInsight}</p>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

export default GrowthChart
