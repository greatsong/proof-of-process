/** 평가 결과 화면과 PDF 저장 */
import { lazy, Suspense, useRef, useState } from 'react'
import { getGradeColor } from '../../constants'
import { describeCounts } from '../../../shared/privacy.js'
import ScoreOverview from './ScoreOverview'
import CriteriaDetail from './CriteriaDetail'
import '../EvaluationResult.css'

const RadarChart = lazy(() => import('./RadarChart'))

const PDF_OPTIONS = {
    margin: 10,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, logging: false, scrollY: 0, windowWidth: 794, backgroundColor: '#ffffff' },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    // 이 묶음들은 두 쪽으로 잘리지 않게 한다.
    pagebreak: { mode: [], avoid: ['.highlight-sections', '.characteristics', '.radar-chart-section', '.score-head', '.detail-item', '.suggestions', '.conversation-flow'] },
}

/** 가린 정보와 뺀 문장을 알려 준다. */
function SafetyNotes({ masked, removedInstructions }) {
    const maskedText = describeCounts(masked || {})
    if (!maskedText && !removedInstructions) return null
    return (
        <ul className="safety-notes">
            {maskedText && <li>{maskedText}를 가리고 평가했어요.</li>}
            {removedInstructions > 0 && (
                <li>점수를 달라고 하는 문장 {removedInstructions}개를 빼고 평가했어요. 이런 문장은 점수에 영향을 주지 않아요.</li>
            )}
        </ul>
    )
}

function EvaluationResult({ result, masked, removedInstructions = 0, rubricName, aiName, onReset }) {
    const [studentId, setStudentId] = useState('')
    const [studentName, setStudentName] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const [saveError, setSaveError] = useState('')
    const reportRef = useRef(null)

    if (!result) return null

    const downloadReport = async () => {
        setIsSaving(true)
        setSaveError('')
        try {
            const { default: html2pdf } = await import('html2pdf.js')
            const parts = ['AI대화평가', studentId.trim(), studentName.trim(), new Date().toISOString().slice(0, 10)]
            document.body.classList.add('is-pdf-rendering')
            await new Promise(resolve => setTimeout(resolve, 500))
            // 그래프는 캔버스를 빼고 RadarChart가 만들어 둔 그림으로 넣는다.
            const report = reportRef.current.cloneNode(true)
            report.querySelectorAll('canvas').forEach(canvas => canvas.remove())
            await html2pdf()
                .set({ ...PDF_OPTIONS, filename: `${parts.filter(Boolean).join('_').replace(/[\\/:*?"<>|\s]+/g, '_')}.pdf` })
                .from(report)
                .save()
        } catch {
            setSaveError('PDF를 만들지 못했습니다. 다시 하거나 화면을 캡처해 주세요.')
        } finally {
            document.body.classList.remove('is-pdf-rendering')
            setIsSaving(false)
        }
    }

    return (
        <>
            <div className="evaluation-result" ref={reportRef}>
                <div className="pdf-summary-page">
                    <div className="pdf-only-header">
                        <h1>AI 대화 평가 보고서</h1>
                        <div className="pdf-info-row">
                            <div className="pdf-student-info">
                                {[['학번', studentId], ['이름', studentName], ['평가 기준', rubricName], ['평가를 도운 AI', aiName]].map(([label, value]) => (
                                    <div className="pdf-info-group" key={label}>
                                        <span className="info-label">{label}</span>
                                        <span className="info-value">{value || '-'}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="pdf-date">만든 때: {new Date().toLocaleString('ko-KR')}</div>
                        </div>
                    </div>

                    <div className="result-header">
                        <h2>평가 결과</h2>
                        <button type="button" onClick={onReset} className="btn btn-secondary btn-sm">새로 평가하기</button>
                    </div>

                    <p className="ai-disclosure">
                        평가를 도운 AI: {aiName}. 점수는 참고이고, 최종 평가는 선생님이 합니다. AI는 틀릴 수 있으니 이상한 점은 선생님께 말해 주세요.
                    </p>

                    {result.needsCare && (
                        <div className="care-note" role="note">
                            <strong>혹시 힘든 일이 있나요?</strong>
                            <p>혼자 두지 말고 믿을 수 있는 선생님이나 어른에게 이야기해 주세요. 청소년상담 1388은 언제든 전화나 문자로 받아요.</p>
                        </div>
                    )}

                    <ScoreOverview result={result} gradeColors={getGradeColor(result.grade)} />

                    <Suspense fallback={null}>
                        <RadarChart criteriaScores={result.criteriaScores} />
                    </Suspense>
                </div>

                <div className="pdf-details-page">
                    <CriteriaDetail result={result} />
                    <SafetyNotes masked={masked} removedInstructions={removedInstructions} />
                </div>
            </div>

            <div className="report-save-section student-info-input card">
                <h3>보고서 저장</h3>
                <p className="info-hint">학번과 이름은 PDF에만 들어가요. 서버로 보내지 않고 저장하지도 않아요.</p>
                <div className="student-info-fields">
                    <div className="form-group">
                        <label htmlFor="studentId">학번 (안 써도 돼요)</label>
                        <input type="text" id="studentId" className="input" value={studentId} autoComplete="off"
                            onChange={e => setStudentId(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label htmlFor="studentName">이름 (안 써도 돼요)</label>
                        <input type="text" id="studentName" className="input" value={studentName} autoComplete="off"
                            onChange={e => setStudentName(e.target.value)} />
                    </div>
                </div>
                {saveError && <p className="form-error" role="alert">{saveError}</p>}
                <div className="result-actions save-actions">
                    <button type="button" onClick={downloadReport} className="btn btn-primary" disabled={isSaving}>
                        {isSaving ? '만드는 중...' : 'PDF로 저장'}
                    </button>
                </div>
            </div>
        </>
    )
}

export default EvaluationResult
