import { useState } from 'react'
import { MODEL_OPTIONS, PROVIDER_NAMES } from '../../../shared/models.js'

const KEY_ENV = { claude: 'CLAUDE_API_KEY', openai: 'OPENAI_API_KEY' }

/** 어떤 AI로 몇 번 평가할지 고른다. API 키는 이 화면에서 다루지 않는다. */
function AiSettingsTab({ settings, keys, legacyStored, onSave, isSaving }) {
    const [draft, setDraft] = useState(settings)
    const { provider, models, evaluationRuns } = draft

    return (
        <div className="card animate-fadeIn">
            <h2 className="card-title">AI 설정</h2>
            <p className="card-description">
                API 키는 서버 환경변수에만 넣습니다. 이 화면에서는 키를 받지도 보여 주지도 않습니다.
            </p>

            {legacyStored && (
                <div className="notice notice-error">
                    예전 설정이 서버에 남아 있습니다. API 키가 들어 있을 수 있어요. 아래에서 한 번 저장하면 지워집니다. 예전에 이 화면에 넣었던 키는 새로 발급해 주세요.
                </div>
            )}

            <div className="form-group">
                <label htmlFor="provider">평가에 쓸 AI</label>
                <select id="provider" className="input" value={provider}
                    onChange={e => setDraft({ ...draft, provider: e.target.value })}>
                    {Object.entries(PROVIDER_NAMES).map(([id, name]) => (
                        <option key={id} value={id}>{name}{keys[id] ? '' : ' (서버에 키 없음)'}</option>
                    ))}
                </select>
                {!keys[provider] && (
                    <p className="form-error">서버 환경변수 {KEY_ENV[provider]}가 비어 있어 지금은 평가가 닫힙니다.</p>
                )}
                <p className="form-hint">
                    AI를 바꾸면 처리방침과 심의 서류의 위탁 업체도 확인해 주세요. Gemini는 18세 미만이 쓰는 앱에 쓸 수 없어 뺐습니다.
                </p>
            </div>

            <div className="form-group">
                <label htmlFor="model">모델</label>
                <select id="model" className="input" value={models[provider]}
                    onChange={e => setDraft({ ...draft, models: { ...models, [provider]: e.target.value } })}>
                    {MODEL_OPTIONS[provider].map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
            </div>

            <div className="form-group">
                <label htmlFor="runs">평가 횟수</label>
                <select id="runs" className="input" value={evaluationRuns}
                    onChange={e => setDraft({ ...draft, evaluationRuns: Number(e.target.value) })}>
                    <option value={1}>1번</option>
                    <option value={3}>3번 하고 가운데 점수 쓰기 (비용 3배)</option>
                </select>
                <p className="form-hint">평가할 때마다 점수가 조금 달라질 수 있어요. 점수를 수행평가에 참고한다면 3번이 좋습니다.</p>
            </div>

            <button type="button" className="btn btn-primary" disabled={isSaving} onClick={() => onSave(draft)}>
                {isSaving ? '저장 중...' : '저장'}
            </button>
        </div>
    )
}

export default AiSettingsTab
