import { useState } from 'react'

const BLANKS = [
    ['claim', 'AI가 한 말 가운데 한 줄', '예: 튀김이 나오면 잔반이 40% 줄어든다'],
    ['source', '무엇으로 확인했나요?', '예: 우리 학교 3주 잔반 기록'],
    ['found', '확인해 보니 어땠나요?', '예: 12% 줄었고, 튀김이 나온 날은 이틀뿐이었다'],
    ['decision', '그래서 어떻게 하기로 했나요?', '예: 40%는 빼고 우리 학교 기록만 쓰기로 했다'],
]

/** AI 답 한 줄을 직접 확인해 보는 활동. 쓴 글은 보내지도 저장하지도 않고 PDF에만 넣는다. */
function CheckActivity() {
    const [answers, setAnswers] = useState({})
    const filled = BLANKS.filter(([key]) => answers[key]?.trim())

    return (
        <section className="summary-card check-activity">
            <h3>AI 답 한 줄 직접 확인하기 (4분)</h3>
            <p className="check-hint">중요한 숫자나 사실을 하나 골라 교과서, 공식 자료, 계산, 실행으로 확인해 보세요. 다른 AI에게 묻는 것은 확인이 아니에요.</p>
            <div className="check-fields">
                {BLANKS.map(([key, label, example]) => (
                    <label key={key}>
                        <span>{label}</span>
                        <textarea className="input" rows={2} maxLength={200} placeholder={example} value={answers[key] || ''}
                            onChange={e => setAnswers(prev => ({ ...prev, [key]: e.target.value }))} />
                    </label>
                ))}
            </div>
            <p className="check-hint check-fields">쓴 글은 보내거나 저장하지 않아요. 아래에서 PDF로 저장하면 함께 들어가요.</p>
            <dl className="check-print">
                {filled.length === 0
                    ? <dd>아직 하지 않음</dd>
                    : filled.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{answers[key].trim()}</dd></div>)}
            </dl>
        </section>
    )
}

export default CheckActivity
