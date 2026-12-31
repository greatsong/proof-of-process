import { useMemo, useState } from 'react'
import { MASK_LABELS, MAX_NAMES, describeCounts, maskPersonalInfo, mergeCounts, parseNames } from '../../shared/privacy.js'
import './MaskReview.css'

const TOKENS = new RegExp(`(${Object.values(MASK_LABELS).map(l => `\\[${l}\\]`).join('|')})`)
const PREVIEW_LEN = 6_000

function Highlighted({ text }) {
    return text.split(TOKENS).map((part, i) =>
        TOKENS.test(part) ? <mark key={i} className="mask-token">{part}</mark> : part)
}

/** 가려진 원래 글자를 종류별로 모은다. 이 화면에서만 보여 주고 어디에도 보내지 않는다. */
function groupFound(found) {
    const groups = new Map()
    for (const { kind, original } of found) {
        if (!groups.has(kind)) groups.set(kind, new Set())
        groups.get(kind).add(original)
    }
    return [...groups].map(([kind, set]) => ({ kind, words: [...set] }))
}

function MaskReview({ content, reflection, initialNames = '', aiName, disabled, onBack, onConfirm }) {
    const [names, setNames] = useState(initialNames)

    const { chat, note, counts, groups } = useMemo(() => {
        const list = parseNames(names)
        const chat = maskPersonalInfo(content, { names: list })
        const note = maskPersonalInfo(reflection, { names: list })
        return { chat, note, counts: mergeCounts(chat.counts, note.counts), groups: groupFound([...chat.found, ...note.found]) }
    }, [content, reflection, names])

    const summary = describeCounts(counts)
    const already = content.split(TOKENS).filter(part => TOKENS.test(part)).length
    const confirm = () => onConfirm({ chatContent: chat.text, reflection: note.text, names: parseNames(names), counts, rawNames: names })

    return (
        <section className="mask-review card" aria-labelledby="mask-title">
            <h2 id="mask-title">보내기 전에 확인해요</h2>

            <p className={`mask-summary ${summary || already ? '' : 'mask-none'}`} role="status">
                {summary ? `${summary}를 가렸어요.` : already > 0 ? `이미 ${already}곳을 가린 글이에요.` : '가릴 것을 찾지 못했어요.'}
            </p>

            {groups.length > 0 && (
                <ul className="mask-groups">
                    {groups.map(({ kind, words }) => (
                        <li key={kind}>
                            <span className="mask-kind">{MASK_LABELS[kind]}</span>
                            <span className="mask-words">{words.slice(0, 6).join(', ')}{words.length > 6 && ` 외 ${words.length - 6}개`}</span>
                        </li>
                    ))}
                </ul>
            )}

            <div className="form-group">
                <label htmlFor="maskNames" className="input-label">더 가릴 말</label>
                <input id="maskNames" className="input" value={names} onChange={e => setNames(e.target.value)}
                    placeholder="내 이름, 친구 이름, 학교 이름" autoComplete="off" aria-describedby="maskNamesHint" />
                <p className="input-hint" id="maskNamesHint">쉼표로 나누어 {MAX_NAMES}개까지 적어요. 가리는 데만 쓰고 저장하지 않아요.</p>
            </div>

            <details className="mask-preview">
                <summary>AI에게 보낼 글 보기</summary>
                <div className="mask-preview-text" tabIndex={0}>
                    <Highlighted text={chat.text.slice(0, PREVIEW_LEN)} />
                    {chat.text.length > PREVIEW_LEN && ` … (전체 ${chat.text.length.toLocaleString('ko-KR')}자)`}
                </div>
            </details>

            <p className="mask-caution">
                자동으로 모두 찾아내지는 못해요. 남은 이름이나 연락처가 보이면 위 칸에 적거나 돌아가서 지워 주세요.
            </p>
            <p className="mask-where">
                아래 단추를 누르면 가린 글이 {aiName}로 보내져 평가에 쓰입니다. 이 앱은 대화와 결과를 서버에 저장하지 않아요.
            </p>

            <div className="step-actions">
                <button type="button" className="btn btn-secondary btn-lg" onClick={() => onBack(names)}>돌아가서 고치기</button>
                <button type="button" className="btn btn-primary btn-lg" onClick={confirm} disabled={disabled}>이대로 평가받기</button>
            </div>
        </section>
    )
}

export default MaskReview
