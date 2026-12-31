import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useEvaluation } from '../context/EvaluationContext'
import ChatInput from '../components/ChatInput'
import MaskReview from '../components/MaskReview'
import EvaluationResult from '../components/EvaluationResult'
import RubricSelector from '../components/RubricSelector'
import StudentGuide from '../components/StudentGuide'
import PinUnlockModal from '../components/PinUnlockModal'
import { evaluateChat, unlockWithPin } from '../services/api'
import { getEvaluationHistory, saveEvaluationToHistory, clearEvaluationHistory } from '../services/evaluationHistory'
import { fetchSharedChat } from '../services/importChat'
import { session } from '../services/storage'
import { maskPersonalInfo, parseNames } from '../../shared/privacy.js'
import './Home.css'

const GrowthChart = lazy(() => import('../components/evaluation/GrowthChart'))

// 당곡 AI에서 가져온 대화. 가린 글만 이 탭에 두어 새로고침해도 이어서 할 수 있게 한다.
const IMPORT_KEY = 'imported-chat'
const EMPTY = { content: '', reflection: '', names: '' }
const STEPS = ['대화 넣기', '가린 곳 확인', '결과 보기']

// 한 번만 쓸 수 있는 가져오기 토큰을 두 번 쓰지 않게 막는다(StrictMode 이중 실행).
let importRequest = null

/** 주소의 #import=토큰을 읽고, 새로고침해도 다시 쓰지 않도록 주소에서 바로 지운다. */
function startImport() {
    const match = window.location.hash.match(/^#import=([a-f0-9]{64})$/i)
    if (match) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search)
        importRequest = fetchSharedChat(match[1])
    }
    return importRequest
}

function Steps({ current }) {
    return (
        <ol className="steps" aria-label="진행 단계">
            {STEPS.map((label, i) => (
                <li key={label} className={i + 1 === current ? 'current' : i + 1 < current ? 'done' : ''}
                    aria-current={i + 1 === current ? 'step' : undefined}>
                    <span className="step-number">{i + 1}</span>{label}
                </li>
            ))}
        </ol>
    )
}

const LOADING = [
    [0, '대화를 읽고 있어요'],
    [5_000, '기준에 맞춰 근거를 찾고 있어요'],
    [15_000, '근거가 대화에 있는지 확인하고 있어요'],
    [30_000, '조금만 더 기다려 주세요'],
]

function Loading() {
    const [text, setText] = useState(LOADING[0][1])
    useEffect(() => {
        const timers = LOADING.map(([ms, message]) => setTimeout(() => setText(message), ms))
        return () => timers.forEach(clearTimeout)
    }, [])
    return (
        <div className="loading-overlay" role="status" aria-live="polite">
            <div className="loading-content">
                <div className="spinner"></div>
                <p className="loading-text">{text}</p>
                <p className="loading-hint">보통 20초쯤 걸리고, 길면 1분까지 걸려요</p>
            </div>
        </div>
    )
}

function Home() {
    const { status, currentRubric, rubrics } = useEvaluation()
    const [step, setStep] = useState(1)
    const [draft, setDraft] = useState(() => ({ ...EMPTY, content: session.load(IMPORT_KEY) || '' }))
    const [draftVersion, setDraftVersion] = useState(0)
    const [notice, setNotice] = useState(null)
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [pending, setPending] = useState(null)
    const [showPin, setShowPin] = useState(false)
    const [outcome, setOutcome] = useState(null)
    const [history, setHistory] = useState(getEvaluationHistory)
    const topRef = useRef(null)

    useEffect(() => {
        const request = startImport()
        if (!request) return
        let live = true
        request.then(({ text, conversation }) => {
            if (!live) return
            if (!text.trim()) throw new Error('불러온 대화에 평가할 내용이 없습니다.')
            const name = conversation.studentName || ''
            session.save(IMPORT_KEY, maskPersonalInfo(text, { names: parseNames(name) }).text)
            setDraft({ ...EMPTY, content: text, names: name })
            setDraftVersion(v => v + 1)
            setNotice({ type: 'success', message: '당곡 AI에서 대화를 가져왔어요. 내용을 살펴보고 평가를 시작하세요.' })
        }).catch(err => {
            if (live) setNotice({ type: 'error', message: err.message || '대화를 가져오지 못했습니다.' })
        }).finally(() => { importRequest = null })
        return () => { live = false }
    }, [])

    const goTo = next => {
        setStep(next)
        setError('')
        topRef.current?.scrollIntoView?.({ block: 'start' })
    }

    const handleInput = (content, reflection) => {
        setDraft(prev => ({ ...prev, content, reflection }))
        setNotice(null)
        goTo(2)
    }

    const runEvaluation = async request => {
        setIsLoading(true)
        setError('')
        try {
            const data = await evaluateChat(request)
            setOutcome({ ...data, rubricName: currentRubric.name })
            const entry = saveEvaluationToHistory(data.result, currentRubric.name)
            setHistory(prev => [entry, ...prev])
            goTo(3)
        } catch (err) {
            if (err.status === 401) setShowPin(true)
            else setError(err.message)
        } finally {
            setIsLoading(false)
        }
    }

    const handleConfirm = masked => {
        const request = {
            chatContent: masked.chatContent,
            reflection: masked.reflection,
            names: masked.names,
            rubricId: currentRubric.id,
        }
        setDraft(prev => ({ ...prev, names: masked.rawNames }))
        setPending(request)
        runEvaluation(request)
    }

    const handlePin = async pin => {
        await unlockWithPin(pin)
        setShowPin(false)
        runEvaluation(pending)
    }

    const handleReset = () => {
        session.remove(IMPORT_KEY)
        setDraft(EMPTY)
        setDraftVersion(v => v + 1)
        setOutcome(null)
        setPending(null)
        goTo(1)
    }

    const handleClearHistory = () => {
        if (!confirm('이 브라우저에 있는 점수 기록을 모두 지울까요?')) return
        clearEvaluationHistory()
        setHistory([])
    }

    const closed = !status.loading && !status.open

    return (
        <div className="home">
            <div className="container" ref={topRef}>
                <section className="hero">
                    <h1 className="hero-title">AI와 나눈 대화에서 <span className="gradient-text">내 생각</span>을 찾아요</h1>
                    <p className="hero-subtitle">결과물이 아니라 묻고, 살피고, 고친 과정을 봅니다.</p>
                </section>

                <Steps current={step} />

                {closed && (
                    <div className="notice notice-error" role="alert">
                        {status.error || '지금은 평가가 닫혀 있습니다. 선생님께 알려 주세요.'}
                    </div>
                )}
                {notice && step === 1 && <div className={`notice notice-${notice.type}`} role="status">{notice.message}</div>}
                {error && <div className="notice notice-error" role="alert">{error}</div>}

                {step === 1 && (
                    <div className="animate-fadeIn">
                        {rubrics.length > 0 && <RubricSelector />}
                        <ChatInput
                            key={draftVersion}
                            onSubmit={handleInput}
                            isLoading={false}
                            disabled={!currentRubric}
                            initialContent={draft.content}
                            initialReflection={draft.reflection}
                        />
                        <StudentGuide />
                    </div>
                )}

                {step === 2 && (
                    <MaskReview
                        content={draft.content}
                        reflection={draft.reflection}
                        initialNames={draft.names}
                        aiName={status.aiName}
                        disabled={isLoading || closed}
                        onBack={names => {
                            setDraft(prev => ({ ...prev, names }))
                            goTo(1)
                        }}
                        onConfirm={handleConfirm}
                    />
                )}

                {step === 3 && outcome && (
                    <div className="animate-slideUp">
                        <EvaluationResult
                            result={outcome.result}
                            masked={outcome.masked}
                            removedInstructions={outcome.removedInstructions}
                            rubricName={outcome.rubricName}
                            aiName={status.aiName}
                            onReset={handleReset}
                        />
                    </div>
                )}

                {step !== 2 && history.length > 0 && (
                    <Suspense fallback={null}>
                        <GrowthChart history={history} onClear={handleClearHistory} />
                    </Suspense>
                )}

                {isLoading && <Loading />}
                {showPin && <PinUnlockModal onUnlock={handlePin} onClose={() => setShowPin(false)} />}
            </div>
        </div>
    )
}

export default Home
