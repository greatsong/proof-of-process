import { useState } from 'react'
import { draftRubric } from '../../services/api'

/** 학생 화면에 보일 루브릭을 만들고 고친다. */
function RubricManageTab({ token, rubrics, browserRubrics, onEdit, onDelete, onCreateNew, onDraft, onUpload, onAuthError, isSaving }) {
    const [topic, setTopic] = useState('')
    const [isDrafting, setIsDrafting] = useState(false)
    const [error, setError] = useState('')

    const handleDraft = async e => {
        e.preventDefault()
        if (!topic.trim() || isDrafting) return
        setIsDrafting(true)
        setError('')
        try {
            const { rubric } = await draftRubric(token, topic.trim())
            onDraft(rubric)
        } catch (err) {
            if (err.status === 401) onAuthError()
            else setError(err.message)
            setIsDrafting(false)
        }
    }

    return (
        <div className="animate-fadeIn">
            <div className="section-header">
                <h2>평가 루브릭</h2>
                <button type="button" onClick={onCreateNew} className="btn btn-primary" disabled={isSaving}>새 루브릭</button>
            </div>
            <p className="card-description">여기 있는 루브릭이 학생 화면에 보입니다. 누구나 볼 수 있으니 학생 이름을 넣지 마세요.</p>

            <form className="draft-form card" onSubmit={handleDraft}>
                <label htmlFor="topic">주제로 초안 만들기</label>
                <div className="draft-row">
                    <input id="topic" className="input" value={topic} maxLength={500} onChange={e => setTopic(e.target.value)}
                        placeholder="예: 기후 데이터로 우리 동네 변화 탐구하기" />
                    <button type="submit" className="btn btn-secondary" disabled={isDrafting || !topic.trim()}>
                        {isDrafting ? '만드는 중...' : '초안 만들기'}
                    </button>
                </div>
                <p className="form-hint">AI가 만든 초안입니다. 살펴보고 고친 뒤 저장해야 학생 화면에 나와요.</p>
                {error && <p className="form-error" role="alert">{error}</p>}
            </form>

            {browserRubrics.length > 0 && (
                <div className="notice notice-success">
                    <span>예전에 이 브라우저에만 저장한 루브릭 {browserRubrics.length}개가 있습니다.</span>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={onUpload} disabled={isSaving}>서버로 옮기기</button>
                </div>
            )}

            <div className="rubric-list">
                {rubrics.map(rubric => (
                    <div key={rubric.id} className="rubric-card card">
                        <div className="rubric-info">
                            <h3>{rubric.name}</h3>
                            <div className="rubric-criteria-preview">
                                {rubric.criteria.map(c => <span key={c.id} className="badge badge-primary">{c.name} {c.weight}%</span>)}
                            </div>
                        </div>
                        <div className="rubric-actions">
                            <button type="button" onClick={() => onEdit(rubric)} className="btn btn-secondary btn-sm" disabled={isSaving}>수정</button>
                            <button type="button" onClick={() => onDelete(rubric)} className="btn btn-ghost btn-sm" disabled={isSaving || rubrics.length === 1}>삭제</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default RubricManageTab
