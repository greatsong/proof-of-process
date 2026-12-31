import { useMemo, useState } from 'react'
import { parseChatContent, analyzeTurns } from '../services/chatParser'
import { readChatFile } from '../services/readChatFile'
import { MAX_CHAT_LEN, MAX_REFLECTION_LEN, MIN_CHAT_LEN } from '../../shared/limits.js'
import './ChatInput.css'

const PLACEHOLDER = `AI와 나눈 대화를 처음부터 끝까지 복사해 붙여 넣으세요.

예시
사용자: 광합성이 뭐야? 화분으로 확인할 방법도 알려 줘.
AI: 광합성은 ...`

function ChatInput({ onSubmit, isLoading, disabled, initialContent, initialReflection }) {
    const [inputMethod, setInputMethod] = useState('paste')
    // 새 대화가 오면 Home이 key를 바꿔 다시 그리므로 처음 값만 받는다.
    const [chatContent, setChatContent] = useState(() => initialContent || '')
    const [reflection, setReflection] = useState(() => initialReflection || '')
    const [error, setError] = useState('')

    const parseResult = useMemo(() => {
        if (chatContent.trim().length < MIN_CHAT_LEN) return null
        const result = parseChatContent(chatContent)
        return { ...result, stats: result.parsed ? analyzeTurns(result.turns) : null }
    }, [chatContent])

    const handleSubmit = e => {
        e.preventDefault()
        if (!chatContent.trim()) return
        if (chatContent.length > MAX_CHAT_LEN) {
            setError(`대화가 너무 길어요. ${MAX_CHAT_LEN.toLocaleString('ko-KR')}자까지 넣을 수 있어요.`)
            return
        }
        setError('')
        onSubmit(chatContent, reflection)
    }

    const handleFile = async e => {
        const file = e.target.files?.[0]
        if (!file) return
        try {
            setChatContent(await readChatFile(file))
            setError('')
        } catch {
            setError('파일을 읽지 못했어요. 대화를 직접 붙여 넣어 주세요.')
        }
        setInputMethod('paste')
    }

    return (
        <div className="chat-input-container">
            <div className="method-tabs">
                <button type="button" className={`method-tab ${inputMethod === 'paste' ? 'active' : ''}`}
                    onClick={() => setInputMethod('paste')}>
                    직접 붙여넣기
                </button>
                <button type="button" className={`method-tab ${inputMethod === 'file' ? 'active' : ''}`}
                    onClick={() => setInputMethod('file')}>
                    파일 업로드
                </button>
            </div>

            <form onSubmit={handleSubmit} className="chat-input-form">
                {inputMethod === 'paste' ? (
                    <div className="input-section">
                        <label htmlFor="chatContent" className="input-label">AI 채팅 내용을 붙여넣으세요</label>
                        <textarea
                            id="chatContent"
                            className="input textarea chat-textarea"
                            value={chatContent}
                            onChange={e => setChatContent(e.target.value)}
                            placeholder={PLACEHOLDER}
                            aria-describedby="chatContentHint"
                            disabled={isLoading || disabled}
                        />
                        <p className="input-hint" id="chatContentHint">
                            건강, 가족, 연락처처럼 민감한 이야기와 다른 사람 이름은 지우고 넣어 주세요.
                        </p>
                        {parseResult && (
                            <p className={`parse-preview ${parseResult.parsed ? 'parse-success' : 'parse-fallback'}`}>
                                {parseResult.parsed
                                    ? `학생 말 ${parseResult.stats.userTurns}번, AI 말 ${parseResult.stats.aiTurns}번을 찾았어요.`
                                    : '누가 한 말인지 나누지 못했어요. 줄 앞에 "사용자:", "AI:"를 붙이면 더 정확해요. 그대로 해도 평가는 됩니다.'}
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="input-section">
                        <label htmlFor="chatFile" className="input-label">채팅 파일 업로드 (.txt, .json, .md, .html, .csv)</label>
                        <div className="file-upload-area">
                            <input type="file" id="chatFile" className="file-input" accept=".txt,.json,.md,.html,.csv"
                                onChange={handleFile} disabled={isLoading || disabled} />
                            <div className="file-upload-placeholder">
                                <p>여기를 눌러 파일을 고르세요</p>
                                <p className="upload-hint">파일은 이 브라우저 안에서만 읽어요</p>
                            </div>
                        </div>
                    </div>
                )}

                <details className="input-section reflection-section" open={Boolean(reflection)}>
                    <summary className="input-label">덧붙일 설명 (안 써도 돼요)</summary>
                    <textarea
                        id="reflection"
                        className="input textarea reflection-textarea"
                        aria-label="덧붙일 설명"
                        value={reflection}
                        maxLength={MAX_REFLECTION_LEN}
                        onChange={e => setReflection(e.target.value)}
                        placeholder="AI 채팅에는 없지만 알려 주고 싶은 활동을 적어 주세요. 예: 손으로 흐름도를 그려 보았습니다."
                        disabled={isLoading || disabled}
                    />
                    <p className="input-hint">점수에는 넣지 않고 전체 의견에만 참고해요.</p>
                </details>

                {error && <p className="form-error" role="alert">{error}</p>}

                <button type="submit" className="btn btn-primary btn-lg submit-btn"
                    disabled={isLoading || disabled || !chatContent.trim()}>
                    {isLoading ? '평가 시작 중...' : '확인하고 평가 시작'}
                </button>
            </form>
        </div>
    )
}

export default ChatInput
