import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchStatus } from '../services/api'
import { loadFromStorage, saveToStorage } from '../services/storage'
import { DEFAULT_RUBRIC } from '../../shared/rubric.js'

const EvaluationContext = createContext()

/** 선생님이 올린 루브릭과 서비스 상태를 서버에서 받아 온다. */
export function EvaluationProvider({ children }) {
    const [status, setStatus] = useState({ loading: true, open: false, aiName: 'AI', rubrics: [DEFAULT_RUBRIC], error: '' })
    const [rubricId, setRubricId] = useState(() => loadFromStorage('currentRubricId'))

    const refreshStatus = useCallback(async () => {
        try {
            const data = await fetchStatus()
            setStatus({ loading: false, error: '', ...data })
        } catch (error) {
            setStatus(prev => ({ ...prev, loading: false, open: false, error: error.message }))
        }
    }, [])

    useEffect(() => {
        refreshStatus()
    }, [refreshStatus])

    const selectRubric = useCallback(rubric => {
        setRubricId(rubric.id)
        saveToStorage('currentRubricId', rubric.id)
    }, [])

    const value = useMemo(() => ({
        status,
        refreshStatus,
        rubrics: status.rubrics,
        currentRubric: status.rubrics.find(r => r.id === rubricId) ?? status.rubrics[0],
        selectRubric,
    }), [status, refreshStatus, rubricId, selectRubric])

    return <EvaluationContext.Provider value={value}>{children}</EvaluationContext.Provider>
}

export function useEvaluation() {
    const context = useContext(EvaluationContext)
    if (!context) throw new Error('useEvaluation must be used within EvaluationProvider')
    return context
}
