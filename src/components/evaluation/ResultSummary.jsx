/** 결과 첫 화면: 대화에서 찾은 내 생각 하나와 지금 해 볼 일 하나 */
function ResultSummary({ result }) {
    const { strength, nextStep, ethicsCheck, speakerUnknown } = result
    return (
        <>
            <section className="summary-card summary-strength">
                <h3>대화에서 찾은 내 생각</h3>
                {strength ? (
                    <>
                        <blockquote>
                            <q>{strength.quote}</q>
                            {strength.turn > 0 && <span className="quote-turn">내 {strength.turn}번째 말</span>}
                        </blockquote>
                        <p>{strength.text}</p>
                    </>
                ) : (
                    <p>이번 대화에서는 내 생각이 드러난 말을 찾지 못했어요. 아래 할 일부터 해 보세요.</p>
                )}
            </section>

            {nextStep && (
                <section className="summary-card summary-next">
                    <h3>지금 해 볼 일 하나</h3>
                    <p>{nextStep}</p>
                </section>
            )}

            {speakerUnknown && (
                <p className="summary-note">누가 한 말인지 자동으로 나누지 못했어요. 근거로 든 말이 정말 내가 한 말인지 확인해 주세요.</p>
            )}
            {ethicsCheck?.result === 'fail' && (
                <p className="summary-note">선생님과 함께 짚어 볼 점이 있어요. {ethicsCheck.reason} 점수에는 넣지 않았어요.</p>
            )}
        </>
    )
}

export default ResultSummary
