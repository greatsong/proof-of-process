import { useEvaluation } from '../context/EvaluationContext'
import './StudentGuide.css'

function Compare({ bad, good }) {
    return (
        <div className="guide-compare">
            <div className="compare-bad"><span className="compare-label">막연한 질문</span><p>{bad}</p></div>
            <div className="compare-good"><span className="compare-label">뚜렷한 질문</span><p>{good}</p></div>
        </div>
    )
}

function RubricGuide({ rubric }) {
    if (!rubric) return null
    return (
        <>
            <p>지금 쓰는 기준은 '{rubric.name}'입니다.</p>
            {rubric.criteria.map(c => (
                <div className="rubric-card" key={c.id}>
                    <div className="rubric-header"><span className="rubric-weight">{c.weight}%</span><h4>{c.name}</h4></div>
                    <p>{c.description}</p>
                    <ul>{c.levels.map(l => <li key={l.score}>{l.score}점: {l.description}</li>)}</ul>
                </div>
            ))}
        </>
    )
}

/** 접었다 펴는 사용 안내 */
function StudentGuide() {
    const { currentRubric } = useEvaluation()

    const sections = [
        ['왜 대화를 평가하나요?', (
            <>
                <p>결과물만 보면 얼마나 고민했는지 알기 어렵습니다. AI와 나눈 대화에는 무엇을 묻고, 어떻게 고치고, 무엇을 의심했는지가 남습니다.</p>
                <p>AI를 얼마나 잘 썼는지가 아니라 <strong>AI와 함께 얼마나 깊이 고민했는지</strong>를 봅니다.</p>
            </>
        )],
        ['AI와 잘 대화하는 방법', (
            <>
                <h4>1. 뚜렷하게 묻기</h4>
                <Compare bad="환경오염에 대해 알려줘" good="고등학생이 집에서 플라스틱을 줄이는 방법 5가지를 예시와 함께 알려줘" />
                <h4>2. 답을 보고 다시 묻기</h4>
                <p>답에서 부족한 곳을 짚고 조건을 더해 물어보세요. "이 부분은 이해가 안 돼. 예를 들어 설명해 줘."</p>
                <h4>3. 의심하고 확인하기</h4>
                <p>AI는 틀릴 수 있어요. 숫자, 날짜, 인용문은 꼭 확인하세요. "이 정보는 어디서 나왔어?"</p>
                <h4>4. 내 것으로 바꾸기</h4>
                <p>그대로 옮기지 말고 내 상황에 맞게 고치고, 내 말로 다시 쓰세요.</p>
            </>
        )],
        ['대화를 복사하는 방법', (
            <>
                <ol>
                    <li>AI 대화 화면에서 전체를 선택해 복사합니다(Ctrl+A, Ctrl+C. 맥은 Cmd).</li>
                    <li>이 화면의 입력 칸에 붙여 넣습니다.</li>
                </ol>
                <p>처음부터 끝까지 복사해 주세요. 일부만 있으면 생각이 이어진 모습을 보기 어렵습니다. 당곡 AI를 썼다면 '평가받기'로 바로 보낼 수 있어요.</p>
            </>
        )],
        ['평가 기준 보기', <RubricGuide key="rubric" rubric={currentRubric} />],
        ['결과를 쓰는 방법', (
            <>
                <ul>
                    <li>근거로 든 내 말을 읽고, 맞는 평가인지 스스로 생각해 보세요.</li>
                    <li>'다음에 해 볼 것' 가운데 하나를 골라 다음 대화에서 해 보세요.</li>
                    <li>대화에 남지 않은 노력은 선생님께 직접 말해 주세요. "비판적 사고 점수가 낮게 나왔는데, 사실 책에서 따로 찾아봤어요."</li>
                </ul>
                <p>점수는 참고입니다. 최종 평가는 선생님이 합니다.</p>
            </>
        )],
        ['내 정보는 어떻게 되나요?', (
            <>
                <ul>
                    <li>이름과 학번을 넣지 않아도 됩니다.</li>
                    <li>보내기 전에 메일, 전화번호, 학번, 적어 준 이름을 가립니다. 모두 찾아내지는 못하니 화면에서 한 번 더 확인해 주세요.</li>
                    <li>가린 대화는 평가하려고 AI 회사로 보냅니다. 이 앱의 서버에는 저장하지 않습니다.</li>
                    <li>점수 기록은 이 브라우저에만 남습니다. 함께 쓰는 컴퓨터라면 화면 아래 '모두 지우기'를 눌러 주세요.</li>
                </ul>
            </>
        )],
    ]

    return (
        <section className="student-guide" aria-labelledby="guide-title">
            <h2 id="guide-title">사용 안내</h2>
            {sections.map(([title, content]) => (
                <details key={title} className="guide-section">
                    <summary>{title}</summary>
                    <div className="section-content">{content}</div>
                </details>
            ))}
        </section>
    )
}

export default StudentGuide
