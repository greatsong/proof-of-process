import ARTICLES from '../data/privacyPolicy.json'
import ClearDataButton from './ClearDataButton'

/**
 * 개인정보 처리방침 본문. 글은 src/data/privacyPolicy.json에 있고 학운위 심의 서류와 같은 원본에서 나온다.
 * 앱이 정보를 다루는 방식을 바꾸면 심의 서류의 원본(제품/proofai.json)을 고쳐 다시 내보낸다.
 */
const CLEAR_ARTICLE = 8 // 제8조(열람, 정정, 삭제, 처리정지)에 '모두 지우기'를 둔다.

function PolicyTable({ heads, rows }) {
    return (
        <div className="privacy-table-wrap">
            <table>
                <thead><tr>{heads.map(head => <th key={head}>{head}</th>)}</tr></thead>
                <tbody>{rows.map(row => (
                    <tr key={row[0]}>{row.map((cell, i) => <td key={heads[i]} data-label={heads[i]}>{cell}</td>)}</tr>
                ))}</tbody>
            </table>
        </div>
    )
}

function PrivacyContent({ onCleared }) {
    return (
        <>
            <p className="privacy-intro">
                당곡고등학교(이하 &lsquo;학교&rsquo;)는 ProofAI에서 학생과 교사의 개인정보를 다음과 같이 처리합니다.
            </p>
            {ARTICLES.map(([title, items], i) => (
                <section className="privacy-section" key={title}>
                    <h3>제{i + 1}조({title})</h3>
                    {items.map(item => (typeof item === 'string'
                        ? <p key={item}>{item}</p>
                        : <PolicyTable key={item[1].join()} heads={item[1]} rows={item[2]} />))}
                    {i + 1 === CLEAR_ARTICLE && <ClearDataButton onCleared={onCleared} />}
                </section>
            ))}
        </>
    )
}

export default PrivacyContent
