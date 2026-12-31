/**
 * 이 앱의 서버(/api)를 부르는 곳
 */
import { fetchWithTimeout } from './utils'
import { session, loadFromStorage } from './storage'

const TOKEN_KEY = 'studentToken'

export class ApiError extends Error {
    constructor(message, { status = 0, code = 'network' } = {}) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.code = code
    }
}

async function request(path, { method = 'GET', body, token, timeoutMs = 15_000 } = {}) {
    let response
    try {
        response = await fetchWithTimeout(`/api/${path}`, {
            method,
            headers: {
                ...(body ? { 'Content-Type': 'application/json' } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            ...(body ? { body: JSON.stringify(body) } : {}),
        }, timeoutMs)
    } catch (error) {
        throw new ApiError(/시간 초과/.test(error.message)
            ? '시간이 너무 오래 걸려 멈췄습니다. 다시 해 주세요.'
            : '연결되지 않았습니다. 인터넷을 확인하고 다시 해 주세요.')
    }
    const data = await response.json().catch(() => null)
    if (!response.ok || !data) {
        throw new ApiError(data?.error || '잠시 문제가 생겼습니다. 조금 뒤에 다시 해 주세요.', {
            status: response.status,
            code: data?.code || 'server',
        })
    }
    return data
}

export const fetchStatus = () => request('status')

/** PIN 확인 뒤 받은 토큰은 이 탭에만 둔다. */
export async function unlockWithPin(pin) {
    const issued = await request('login', { method: 'POST', body: { role: 'student', password: pin } })
    session.save(TOKEN_KEY, issued)
}

function studentToken() {
    const saved = session.load(TOKEN_KEY)
    if (!saved?.token || saved.expiresAt * 1000 < Date.now()) return null
    return saved.token
}

export async function evaluateChat({ chatContent, reflection, names, rubricId }) {
    const token = studentToken()
    if (!token) throw new ApiError('선생님이 알려 준 PIN이 필요합니다.', { status: 401, code: 'auth' })
    try {
        return await request('evaluate', {
            method: 'POST',
            token,
            body: { chatContent, reflection, names, rubricId },
            timeoutMs: 65_000,
        })
    } catch (error) {
        if (error.status === 401) session.remove(TOKEN_KEY)
        throw error
    }
}

/* 관리자. 토큰은 저장하지 않고 화면이 열려 있는 동안만 들고 있는다. */
export const loginAdmin = password => request('login', { method: 'POST', body: { role: 'admin', password } })
export const fetchConfig = token => request('config', { token })
export const saveConfig = (token, settings) => request('config', { method: 'POST', token, body: { settings } })
export const draftRubric = (token, topic) => request('rubric', { method: 'POST', token, body: { topic }, timeoutMs: 60_000 })

/** 예전 판에서 이 브라우저에만 저장해 둔 루브릭 */
export function loadBrowserRubrics() {
    const saved = loadFromStorage('rubrics')
    return Array.isArray(saved) ? saved.filter(r => r?.id !== 'default') : []
}
