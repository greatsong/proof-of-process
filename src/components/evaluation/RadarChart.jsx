/**
 * RadarChart - Chart.js 레이더 차트 (역량 분포도)
 */
import {
    Chart as ChartJS,
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    Tooltip,
    Legend
} from 'chart.js'
import { useMemo, useRef } from 'react'
import { Radar } from 'react-chartjs-2'

// Chart.js 컴포넌트 등록
ChartJS.register(
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    Tooltip,
    Legend
)

function getRadarInsight(criteriaScores) {
    const percentages = criteriaScores.map(c => (c.score / c.maxScore) * 100)
    const max = Math.max(...percentages)
    const min = Math.min(...percentages)
    const range = max - min
    const avgPct = percentages.reduce((a, b) => a + b, 0) / percentages.length

    const bestIdx = percentages.indexOf(max)
    const weakIdx = percentages.indexOf(min)
    const bestName = criteriaScores[bestIdx].name
    const weakName = criteriaScores[weakIdx].name

    if (range <= 15) {
        return `항목들이 고르게 나왔어요. (평균 ${Math.round(avgPct)}%)`
    }
    return `가장 높은 항목은 '${bestName}', 다음에 더 해 볼 항목은 '${weakName}'이에요.`
}

function RadarChart({ criteriaScores }) {
    // PDF에는 캔버스 대신 같은 그림을 넣는다. 휴대폰에서 캔버스를 그대로 옮기면 늘어난다.
    const printImage = useRef(null)
    const plugins = useMemo(() => [{
        id: 'printImage',
        afterRender: chart => { if (printImage.current) printImage.current.src = chart.toBase64Image() },
    }], [])

    if (!criteriaScores || criteriaScores.length < 3) return null

    const data = {
        labels: criteriaScores.map(c =>
            c.name.length > 8 ? c.name.slice(0, 8) + '...' : c.name
        ),
        datasets: [{
            label: '점수 (%)',
            data: criteriaScores.map(c => (c.score / c.maxScore) * 100),
            backgroundColor: 'rgba(232, 89, 12, 0.2)',
            borderColor: 'rgba(232, 89, 12, 1)',
            borderWidth: 2,
            pointBackgroundColor: 'rgba(232, 89, 12, 1)',
            pointBorderColor: '#fff',
            pointHoverBackgroundColor: '#fff',
            pointHoverBorderColor: 'rgba(232, 89, 12, 1)'
        }]
    }

    const options = {
        responsive: true,
        animation: false, // 움직이는 중에 PDF를 만들면 값이 빠진다
        maintainAspectRatio: true,
        scales: {
            r: {
                beginAtZero: true,
                max: 100,
                ticks: {
                    stepSize: 50,
                    font: { size: 10 }
                },
                pointLabels: {
                    font: { size: 11, weight: 'bold' }
                }
            }
        },
        plugins: {
            legend: { display: false },
            tooltip: {
                callbacks: {
                    label: (context) => `${context.raw.toFixed(0)}%`
                }
            }
        }
    }

    return (
        <div className="radar-chart-section card">
            <h3>한눈에 보기</h3>
            <div className="radar-chart-container">
                <Radar data={data} options={options} plugins={plugins} />
                <img ref={printImage} className="radar-print" alt="" />
            </div>
            <p className="radar-insight">{getRadarInsight(criteriaScores)}</p>
        </div>
    )
}

export default RadarChart
