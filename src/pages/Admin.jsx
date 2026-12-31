import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useEvaluation } from '../context/EvaluationContext'
import { fetchConfig, loadBrowserRubrics, saveConfig } from '../services/api'
import { removeFromStorage } from '../services/storage'
import RubricEditor from '../components/RubricEditor'
import AiSettingsTab from '../components/admin/AiSettingsTab'
import RubricManageTab from '../components/admin/RubricManageTab'
import './Admin.css'

function Login({ onLogin, notice }) {
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [isChecking, setIsChecking] = useState(false)

    const handleSubmit = async e => {
        e.preventDefault()
        if (!password || isChecking) return
        setIsChecking(true)
        setError('')
        try {
            await onLogin(password)
        } catch (err) {
            setError(err.message)
            setPassword('')
            setIsChecking(false)
        }
    }

    return (
        <div className="admin">
            <div className="container">
                <div className="login-card card">
                    <div className="login-header">
                        <h1>관리자 로그인</h1>
                        <p className="login-hint">{notice || '한 시간이 지나거나 화면을 새로 열면 다시 로그인합니다.'}</p>
                    </div>
                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="form-group">
                            <label htmlFor="password">비밀번호</label>
                            <input type="password" id="password" className="input" value={password} autoComplete="current-password"
                                onChange={e => setPassword(e.target.value)} />
                        </div>
                        {error && <div className="form-error" role="alert">{error}</div>}
                        <button type="submit" className="btn btn-primary btn-lg" disabled={!password || isChecking}>
                            {isChecking ? '확인 중...' : '로그인'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}

function Admin() {
    const { adminToken, login, logout } = useAuth()
    const { refreshStatus } = useEvaluation()
    const [config, setConfig] = useState(null)
    const [activeTab, setActiveTab] = useState('ai')
    const [editing, setEditing] = useState(null) // { rubric, isNew }
    const [message, setMessage] = useState(null)
    const [isSaving, setIsSaving] = useState(false)
    const [loginNotice, setLoginNotice] = useState('')
    const [browserRubrics, setBrowserRubrics] = useState(loadBrowserRubrics)

    const handleAuthError = useCallback(() => {
        setLoginNotice('시간이 지나 다시 로그인해야 합니다.')
        setConfig(null)
        logout()
    }, [logout])

    useEffect(() => {
        if (!adminToken) return
        let live = true
        fetchConfig(adminToken).then(data => live && setConfig(data)).catch(err => {
            if (!live) return
            if (err.status === 401) handleAuthError()
            else setMessage({ type: 'error', text: err.message })
        })
        return () => { live = false }
    }, [adminToken, handleAuthError])

    /** 저장에 성공했을 때만 true */
    const save = async (settings, text) => {
        setIsSaving(true)
        setMessage(null)
        try {
            setConfig(await saveConfig(adminToken, settings))
            setMessage({ type: 'success', text })
            refreshStatus()
            return true
        } catch (err) {
            if (err.status === 401) handleAuthError()
            else setMessage({ type: 'error', text: err.message })
            return false
        } finally {
            setIsSaving(false)
        }
    }

    if (!adminToken) return <Login onLogin={login} notice={loginNotice} />

    const banner = message && <div className={`notice notice-${message.type}`} role="status">{message.text}</div>

    if (!config) {
        return <div className="admin"><div className="container">{banner || <p>설정을 불러오는 중입니다.</p>}</div></div>
    }

    const { settings, keys, legacyStored } = config
    const { rubrics } = settings
    const saveRubrics = (next, text) => save({ ...settings, rubrics: next }, text)

    if (editing) {
        const handleSave = async rubric => {
            const saved = { ...rubric, id: editing.isNew ? `r${Date.now().toString(36)}` : editing.rubric.id }
            const next = editing.isNew ? [...rubrics, saved] : rubrics.map(r => (r.id === saved.id ? saved : r))
            if (await saveRubrics(next, '루브릭을 저장했습니다. 학생 화면에 바로 보입니다.')) setEditing(null)
        }
        return (
            <div className="admin">
                <div className="container">
                    {banner}
                    <RubricEditor rubric={editing.rubric} isSaving={isSaving} onSave={handleSave} onCancel={() => setEditing(null)} />
                </div>
            </div>
        )
    }

    const uploadBrowserRubrics = async () => {
        const known = new Set(rubrics.map(r => r.id))
        const next = [...rubrics, ...browserRubrics.filter(r => !known.has(r.id))]
        if (await saveRubrics(next, '이 브라우저의 루브릭을 서버로 옮겼습니다.')) {
            removeFromStorage('rubrics')
            setBrowserRubrics([])
        }
    }

    const tabs = [['ai', 'AI 설정'], ['rubrics', '루브릭']]
    return (
        <div className="admin">
            <div className="container">
                <div className="admin-header">
                    <h1>관리자 설정</h1>
                    <button type="button" onClick={() => { setConfig(null); logout() }} className="btn btn-ghost">로그아웃</button>
                </div>
                {banner}
                <div className="tabs" role="tablist">
                    {tabs.map(([id, label]) => (
                        <button key={id} type="button" role="tab" aria-selected={activeTab === id}
                            className={`tab ${activeTab === id ? 'active' : ''}`} onClick={() => setActiveTab(id)}>{label}</button>
                    ))}
                </div>
                <div className="tab-content">
                    {activeTab === 'ai' && (
                        <AiSettingsTab settings={settings} keys={keys} legacyStored={legacyStored} isSaving={isSaving}
                            onSave={draft => save({ ...draft, rubrics }, '저장했습니다.')} />
                    )}
                    {activeTab === 'rubrics' && (
                        <RubricManageTab token={adminToken} rubrics={rubrics} browserRubrics={browserRubrics} isSaving={isSaving}
                            onAuthError={handleAuthError}
                            onUpload={uploadBrowserRubrics}
                            onCreateNew={() => setEditing({ rubric: null, isNew: true })}
                            onDraft={rubric => setEditing({ rubric, isNew: true })}
                            onEdit={rubric => setEditing({ rubric, isNew: false })}
                            onDelete={rubric => {
                                if (confirm(`'${rubric.name}' 루브릭을 삭제할까요? 학생 화면에서도 바로 사라집니다.`)) {
                                    saveRubrics(rubrics.filter(r => r.id !== rubric.id), '루브릭을 삭제했습니다.')
                                }
                            }} />
                    )}
                </div>
            </div>
        </div>
    )
}

export default Admin
