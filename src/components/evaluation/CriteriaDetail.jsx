/** 항목별 점수, 대화에서 찾은 근거, 다음에 해 볼 것 */

function levelClass(percentage) {
    if (percentage >= 90) return 'level-excellent'
    if (percentage >= 70) return 'level-good'
    if (percentage >= 50) return 'level-average'
    if (percentage >= 30) return 'level-poor'
    return 'level-low'
}

const DETAILS = [
    ['evidence', 'evidence', '이 점수를 준 까닭'],
    ['strengths', 'strengths', '잘한 점'],
    ['weaknesses', 'weaknesses', '아쉬운 점'],
    ['improvement', 'improvement', '이렇게 물어볼 수 있어요'],
    ['nextSteps', 'next-steps', '다음에 해 볼 것'],
]

function Quotes({ cs }) {
    if (cs.quotes.length === 0) {
        return cs.needsTeacher
            ? <p className="quote-missing">대화에서 근거를 찾지 못했어요. 이 점수는 선생님 확인이 필요해요.</p>
            : <p className="quote-none">이 항목을 보여 주는 말을 대화에서 찾지 못했어요.</p>
    }
    return (
        <ul className="quote-list" aria-label="내가 한 말에서 찾은 근거">
            {cs.quotes.map(({ turn, text }) => (
                <li key={`${turn}-${text}`}>
                    <q>{text}</q>
                    {turn > 0 && <span className="quote-turn">내 {turn}번째 말</span>}
                </li>
            ))}
        </ul>
    )
}

function CriteriaDetail({ result }) {
    const { criteriaScores, qualitativeEvaluation, suggestions, conversationFlow, quoteSummary } = result
    return (
        <>
            <div className="criteria-scores card">
                <h3>항목별 근거</h3>
                {quoteSummary && (
                    <p className="quote-summary">
                        근거로 든 말 {quoteSummary.shown}개는 모두 대화에 실제로 있는지 확인했어요.
                        {quoteSummary.dropped > 0 && ` 대화에서 그대로 찾지 못한 인용 ${quoteSummary.dropped}개는 뺐어요.`}
                    </p>
                )}
                <div className="score-bars">
                    {criteriaScores.map(cs => (
                        <div key={cs.criterionId} className="score-bar-item">
                            <div className="score-head">
                                <div className="score-bar-header">
                                    <span className="score-bar-name">{cs.name}</span>
                                    <span className="score-bar-value">{cs.score} / {cs.maxScore}</span>
                                </div>
                                <div className="score-bar-track">
                                    <div className={`score-bar-fill ${levelClass(cs.percentage)}`} style={{ width: `${cs.percentage}%` }} />
                                </div>
                                <Quotes cs={cs} />
                            </div>
                            <div className="score-detail">
                                {DETAILS.filter(([key]) => cs[key]).map(([key, className, label]) => (
                                    <div key={key} className={`detail-item ${className}`}>
                                        <span className="detail-label">{label}</span>
                                        <p>{cs[key]}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {suggestions.length > 0 && (
                <div className="suggestions card">
                    <h3>다음 대화에서 해 볼 것</h3>
                    <ul className="suggestion-list">
                        {suggestions.map((text, i) => <li key={i}>{text}</li>)}
                    </ul>
                </div>
            )}

            {qualitativeEvaluation && (
                <div className="qualitative card">
                    <h3>전체 의견</h3>
                    <div className="qualitative-content">{qualitativeEvaluation}</div>
                </div>
            )}

            {conversationFlow && (
                <div className="conversation-flow card">
                    <h3>대화가 흘러간 모습</h3>
                    <div className="flow-content">{conversationFlow}</div>
                </div>
            )}
        </>
    )
}

export default CriteriaDetail
