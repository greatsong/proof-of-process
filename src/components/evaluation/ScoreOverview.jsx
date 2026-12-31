/** 참고 점수, 대화 방식, 가장 잘한 점과 다음에 해 볼 것 */

const MODES = {
    delegation: { label: '맡기기', text: 'AI에게 결과물을 맡긴 대화예요.' },
    debugging: { label: '고쳐 가기', text: '안 되는 곳을 AI와 함께 고쳐 간 대화예요.' },
    comprehension: { label: '받고 나서 이해하기', text: 'AI 답을 받은 뒤 뜻을 물어 이해한 대화예요.' },
    inquiry: { label: '따져 보며 탐구하기', text: '내 생각을 먼저 말하고 AI와 따져 본 대화예요.' },
}

const ratio = cs => cs.score / cs.maxScore

function ScoreOverview({ result, gradeColors }) {
    const { totalScore, grade, criteriaScores, characteristics, evaluationMeta, ethicsCheck } = result
    const mode = MODES[result.interactionMode]
    const best = criteriaScores.reduce((a, b) => (ratio(b) > ratio(a) ? b : a))
    const growth = criteriaScores.reduce((a, b) => (ratio(b) < ratio(a) ? b : a))
    const range = evaluationMeta?.scoreRange

    return (
        <>
            <div className="score-summary">
                <div className="total-score">
                    <div className="grade-circle" style={{ '--grade-color': gradeColors.color, '--grade-glow-color': gradeColors.glow }}>
                        <span className="grade" aria-label={`참고 등급 ${grade}`}>{grade}</span>
                    </div>
                    <div className="score-info">
                        <div className="score-value">{totalScore}<span className="score-max">/100</span></div>
                        <div className="score-label">참고 점수</div>
                    </div>
                </div>

                {mode && (
                    <div className="interaction-badge">
                        <div className="badge-content">
                            <span className="badge-label">대화 방식</span>
                            <span className="badge-value">{mode.label}</span>
                            <span className="badge-hint">{mode.text}</span>
                        </div>
                    </div>
                )}

                {evaluationMeta?.runs > 1 && (
                    <p className="reliability-badge">
                        {evaluationMeta.runs}번 평가해 가운데 점수를 썼어요 ({range.min}점에서 {range.max}점 사이)
                    </p>
                )}

                {ethicsCheck?.result === 'fail' && (
                    <p className="ethics-note">선생님과 함께 짚어 볼 점이 있어요. {ethicsCheck.reason}</p>
                )}
            </div>

            <div className="highlight-sections">
                <div className="highlight-card best-point">
                    <h4>가장 잘한 점</h4>
                    <p className="highlight-title">{best.name}</p>
                    <p className="highlight-text">{best.strengths || best.evidence}</p>
                </div>
                <div className="highlight-card growth-point">
                    <h4>다음에 해 볼 것</h4>
                    <p className="highlight-title">{growth.name}</p>
                    <p className="highlight-text">{growth.nextSteps || growth.improvement}</p>
                </div>
            </div>

            {characteristics.length > 0 && (
                <div className="characteristics card">
                    <h3>이 대화의 특징</h3>
                    <ul className="characteristic-list">
                        {characteristics.map((text, i) => <li key={i}>{text}</li>)}
                    </ul>
                </div>
            )}
        </>
    )
}

export default ScoreOverview
