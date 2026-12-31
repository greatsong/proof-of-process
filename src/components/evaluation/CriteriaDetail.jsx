/** 접어 두는 부분: 참고 점수와 항목별 근거 */

const PENDING_TEXT = {
    unseen: '',
    unverified: '내 말에서 근거를 찾지 못해 점수를 내지 않았어요. 선생님과 함께 확인해 주세요.',
    split: '여러 번 평가한 점수가 크게 달라 점수를 내지 않았어요. 선생님과 함께 확인해 주세요.',
}

function Criterion({ cs }) {
    return (
        <li className="criterion">
            <div className="criterion-head">
                <span className="criterion-name">{cs.name}</span>
                <span className={cs.pending ? 'criterion-pending' : 'criterion-score'}>
                    {cs.pending ? '이 대화로는 알 수 없음' : `${cs.score} / ${cs.maxScore}`}
                </span>
            </div>
            {!cs.pending && (
                <div className="criterion-track" aria-hidden="true"><div style={{ width: `${cs.percentage}%` }} /></div>
            )}
            {cs.quotes.length > 0 && (
                <ul className="quote-list" aria-label="내가 한 말에서 찾은 근거">
                    {cs.quotes.map(({ turn, text }) => (
                        <li key={`${turn}-${text}`}>
                            <q>{text}</q>
                            {turn > 0 && <span className="quote-turn">내 {turn}번째 말</span>}
                        </li>
                    ))}
                </ul>
            )}
            <p>{PENDING_TEXT[cs.pending] || cs.reason}</p>
        </li>
    )
}

function CriteriaDetail({ result }) {
    const { totalScore, criteriaScores, quoteSummary, evaluationMeta } = result
    const pending = criteriaScores.filter(cs => cs.pending).length
    return (
        <details className="criteria-detail">
            <summary>점수와 근거 보기</summary>
            <p className="total-line">
                {totalScore === null
                    ? `알 수 없는 항목이 ${pending}개 있어 합계를 내지 않았어요. 점수가 낮다는 뜻이 아니에요.`
                    : <>참고 점수 <strong>{totalScore}</strong> / 100</>}
            </p>
            {evaluationMeta?.runs > 1 && <p className="detail-note">{evaluationMeta.runs}번 평가해 가운데 점수를 썼어요.</p>}
            <ul className="criteria-list">
                {criteriaScores.map(cs => <Criterion key={cs.criterionId} cs={cs} />)}
            </ul>
            {quoteSummary?.shown > 0 && (
                <p className="detail-note">
                    근거로 든 말 {quoteSummary.shown}개는 모두 대화에 실제로 있는지 확인했어요.
                    {quoteSummary.dropped > 0 && ` 그대로 찾지 못한 인용 ${quoteSummary.dropped}개는 뺐어요.`}
                </p>
            )}
        </details>
    )
}

export default CriteriaDetail
