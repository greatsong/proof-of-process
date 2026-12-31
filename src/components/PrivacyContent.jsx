import ClearDataButton from './ClearDataButton'

/**
 * 개인정보 처리방침 본문. 코드가 실제로 하는 일만 적는다.
 * 기능을 바꾸면 여기도 함께 고친다. [대괄호]는 학교가 확인해 채울 칸이다.
 */

const ITEM_HEADS = ['항목', '목적', '두는 곳과 기간']
const ITEMS = [
    ['AI와 나눈 대화, 덧붙인 설명', '평가', '서버는 가리고 평가하는 동안(길어도 1분)만 다루고 저장하지 않음'],
    ['가릴 이름 (안 써도 됨)', '대화에서 이름을 가리기', '서버는 가리는 동안만 다루고 저장하지 않음. AI 회사로 보내지 않음'],
    ['평가 결과', '학생에게 보여 주기', '서버에 저장하지 않음. 화면을 닫으면 사라짐'],
    ['점수 기록: 날짜, 평가 기준 이름, 점수, 등급', '내 점수가 달라진 모습 보기', '쓰는 사람의 브라우저에만 최근 50번까지. 지울 때까지 남음'],
    ['당곡 AI에서 가져온 대화 (직접 보낸 때만)', '평가', '이름을 가린 글만 브라우저 탭에 둠. 탭을 닫으면 사라짐'],
    ['PIN 확인 표시', 'PIN을 다시 묻지 않기', '브라우저 탭에만 둠. 4시간 뒤 못 쓰고 탭을 닫으면 사라짐'],
    ['접속 주소(IP)를 알아볼 수 없게 바꾼 값', '요청 횟수 제한', '평가 1시간, PIN 10분, 관리자 로그인 15분 뒤 자동으로 지워짐'],
    ['PDF에 넣을 학번과 이름 (안 써도 됨)', 'PDF 만들기', '서버로 보내지 않음. 내려받은 파일에만 남음'],
]

const PROCESSORS = [
    {
        name: 'Vercel Inc.', country: '미국 [서버 지역 확인]', work: '웹 서버 운영, 횟수 제한 값 보관(Upstash 저장소 [연결 상태 확인])',
        what: '접속 기록(IP, 시각, 브라우저 종류), 처리 중인 대화', keep: '접속 기록 [Vercel 요금제의 보관 기간 확인]. 대화는 저장하지 않음',
    },
    {
        name: 'Anthropic, PBC (Claude API)', country: '미국 [처리 지역 확인]', work: '대화 평가',
        what: '가린 대화, 가린 설명, 평가 기준', keep: '30일 안에 삭제. 이용 규칙 위반 확인, 법에 따른 보관 등은 예외 [계약 조건 확인]',
    },
    {
        name: 'OpenAI (GPT API), 관리자가 고른 때만', country: '미국 [처리 지역 확인]', work: '대화 평가',
        what: '가린 대화, 가린 설명, 평가 기준', keep: '악용 방지 기록 최대 30일. 법에 따른 보관 등은 예외 [계약 조건 확인]',
    },
]

function Section({ id, title, children }) {
    return (
        <section className="privacy-section">
            <h3>{id}. {title}</h3>
            {children}
        </section>
    )
}

function PrivacyContent({ onCleared }) {
    return (
        <>
            <p className="privacy-intro">
                [학교 이름]이 운영하는 ProofAI(이하 '이 앱')는 학생이 AI와 나눈 대화를 읽고 생각의 과정을 평가하도록 돕습니다.
            </p>

            <Section id="1-1" title="꼭 필요한 것만 받습니다">
                <ul>
                    <li>회원 가입이 없습니다. 이름, 학번, 메일 주소를 넣지 않아도 모든 기능을 쓸 수 있습니다.</li>
                    <li>꼭 필요한 것은 평가받을 대화뿐입니다. 덧붙일 설명, 가릴 이름, PDF에 넣을 학번과 이름은 안 써도 됩니다.</li>
                    <li>건강, 가족, 종교, 정치 의견 같은 민감한 정보와 다른 사람 이름은 넣지 말아 주세요.</li>
                </ul>
            </Section>

            <Section id="1-2" title="쓰는 목적">
                <p>대화 평가와 피드백, 횟수 제한에만 씁니다. 광고나 다른 목적에 쓰지 않고, 목적이 바뀌면 먼저 알리고 동의를 받습니다.</p>
            </Section>

            <Section id="1-3" title="다루는 항목과 보유 기간">
                <div className="privacy-table-wrap">
                    <table>
                        <thead><tr>{ITEM_HEADS.map(head => <th key={head}>{head}</th>)}</tr></thead>
                        <tbody>{ITEMS.map(row => (
                            <tr key={row[0]}>{row.map((cell, i) => <td key={cell} data-label={ITEM_HEADS[i]}>{cell}</td>)}</tr>
                        ))}</tbody>
                    </table>
                </div>
                <p>
                    당곡 AI의 '평가받기'로 넘어온 때는 당곡 AI가 이름, 대화 제목, 대화 내용을 이 앱의 화면으로 보냅니다.
                    이름은 '더 가릴 말' 칸에 미리 넣어 대화에서 가리는 데만 쓰고, 제목은 쓰지 않습니다.
                </p>
            </Section>

            <Section id="2-1" title="안전하게 지키는 방법">
                <ul>
                    <li>AI 회사로 보내기 전에 서버가 메일 주소, 전화번호, 주민등록번호, 학번 꼴, 비밀 키, 적어 준 이름을 가립니다. 정해진 꼴만 찾으므로 모두 걸러 내지는 못합니다. 그래서 보내기 전에 가린 곳을 화면에서 확인합니다.</li>
                    <li>대화와 결과를 서버 저장소와 오류 기록에 남기지 않습니다. 오류는 종류만 남깁니다.</li>
                    <li>브라우저와 서버 사이는 암호화해 주고받습니다(HTTPS).</li>
                    <li>설정은 관리자 비밀번호로만 열고 1시간 뒤 다시 확인합니다. AI 회사의 API 키는 서버에만 두고 화면으로 보내지 않습니다.</li>
                    <li>PIN과 비밀번호를 여러 번 틀리면 잠시 막습니다. 평가 횟수도 제한합니다.</li>
                </ul>
            </Section>

            <Section id="3-1" title="보기, 고치기, 지우기, 멈추기">
                <ul>
                    <li>보기: 점수 기록은 이 브라우저의 '내 점수 기록'에서 볼 수 있습니다. 서버에는 저장한 기록이 없습니다.</li>
                    <li>고치기: 평가가 사실과 다르면 선생님께 말해 주세요. 점수는 참고이고 최종 평가는 선생님이 합니다.</li>
                    <li>지우기: 아래 '모두 지우기'를 누르면 이 앱이 이 브라우저에 남긴 것이 모두 지워집니다. 여러 사람이 쓰는 컴퓨터라면 꼭 눌러 주세요.</li>
                    <li>멈추기: 이 앱을 쓰지 않겠다고 선생님께 말하면 됩니다. 불이익은 없으며 [대신할 평가 방법]으로 할 수 있습니다.</li>
                    <li>그 밖의 요청은 아래 보호책임자에게 하면 [처리 기한] 안에 답합니다. 보호자도 요청할 수 있습니다.</li>
                </ul>
                <ClearDataButton onCleared={onCleared} />
            </Section>

            <Section id="4-1" title="만 14세 미만">
                <p>고등학생이 쓰는 앱입니다. 만 14세 미만은 쓰지 않습니다. 써야 할 일이 생기면 먼저 법정대리인의 동의를 받습니다. [동의서 양식 확인]</p>
            </Section>

            <Section id="5-1" title="개인정보 보호책임자">
                <p>[보호책임자 이름과 직위], [전화번호], [메일 주소]</p>
                <p>도움을 받을 수 있는 곳: 개인정보침해 신고센터 118, 개인정보 분쟁조정위원회 1833-6972</p>
            </Section>

            <Section id="5-2" title="다른 곳에 주는 일">
                <p>목적을 벗어나 제3자에게 주지 않습니다. 법에 따른 요구가 있을 때만 예외입니다. 일을 맡기는 회사는 5-3에 적었습니다.</p>
            </Section>

            <Section id="5-3" title="일을 맡기는 회사와 국외 이전">
                <div className="privacy-table-wrap">
                    <table>
                        <thead><tr><th>회사</th><th>나라</th><th>맡기는 일</th><th>넘어가는 것</th><th>보관</th></tr></thead>
                        <tbody>
                            {PROCESSORS.map(p => (
                                <tr key={p.name}>
                                    <td data-label="회사">{p.name}</td>
                                    <td data-label="나라">{p.country}</td>
                                    <td data-label="맡기는 일">{p.work}</td>
                                    <td data-label="넘어가는 것">{p.what}</td>
                                    <td data-label="보관">{p.keep}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <ul>
                    <li>넘어가는 때와 방법: 앱에 접속하거나 평가를 시작할 때 인터넷으로 암호화해 보냅니다.</li>
                    <li>AI 회사는 API로 받은 글을 기본 설정에서 AI 학습에 쓰지 않습니다. 이 앱은 학습에 쓰도록 설정을 바꾸지 않습니다. [계정 설정 확인]</li>
                    <li>원하지 않으면 평가를 시작하지 않으면 됩니다. 이때는 AI 평가를 받을 수 없고 [대신할 평가 방법]으로 합니다.</li>
                </ul>
            </Section>

            <p className="privacy-date">시행일: [시행일]</p>
        </>
    )
}

export default PrivacyContent
