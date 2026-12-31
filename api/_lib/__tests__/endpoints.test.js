// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

// 실제 KV에 닿지 않게 막는다. 처리 함수에는 메모리 저장소를 넣는다.
vi.mock('@vercel/kv', () => ({ kv: {} }))

import { DEV_ENV, fakeAi, memoryStore } from '../../../scripts/devApi.js'
import { createHandler as status } from '../../status.js'
import { createHandler as health } from '../../health.js'
import { createHandler as login, LOGIN_LIMITS } from '../../login.js'
import { createHandler as config } from '../../config.js'
import { createHandler as evaluate, EVALUATE_LIMITS } from '../../evaluate.js'
import { createHandler as rubric } from '../../rubric.js'
import { CONFIG_KEY, LEGACY_KEY } from '../settings.js'
import { AiError } from '../ai.js'
import { DEFAULT_RUBRIC } from '../../../shared/rubric.js'

const env = { ...DEV_ENV, CLAUDE_API_KEY: 'sk-ant-server-secret-value' }
const ORIGIN = 'http://localhost:5173'
const LEAKED = 'sk-ant-old-leaked-key-in-kv'
const LEGACY = { provider: 'gemini', apiKey: LEAKED, apiKeys: { claude: LEAKED }, token: 'old-token', adminPassword: 'x' }
const CHAT = `사용자: 나는 김하늘이야. 광합성 실험을 하려는데 어떤 조건을 똑같이 맞춰야 할까? 내 메일은 haneul@example.com이야.

AI: 빛의 세기와 온도를 맞추는 것이 좋습니다.

사용자: 온도는 왜 맞춰야 해? 근거가 되는 자료를 같이 알려 줘. 전화는 010-1234-5678이야.

AI: 효소 활성이 온도에 따라 달라지기 때문입니다.`

let store
let ai

beforeEach(() => {
    store = memoryStore()
    ai = vi.fn(options => fakeAi(options))
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T03:00:00Z') })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
})

async function call(create, { method = 'POST', body, token, origin = ORIGIN, ip = '10.0.0.1', useEnv = env, raw } = {}) {
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v }, end(text) { this.text = text } }
    const headers = { 'x-real-ip': ip, ...(origin ? { origin } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }
    await create({ env: useEnv, store, call: ai })({ method, headers, body: raw ?? body }, res)
    return { status: res.statusCode, body: JSON.parse(res.text), text: res.text, headers: res.headers }
}

const tokenFor = async role => {
    const password = role === 'admin' ? env.ADMIN_PASSWORD : env.SECRET_API_PIN
    return (await call(login, { body: { role, password } })).body.token
}
const goodBody = { chatContent: CHAT, names: ['김하늘'], rubricId: DEFAULT_RUBRIC.id }

describe('설정 읽기와 바꾸기는 관리자만', () => {
    it.each(['GET', 'POST'])('인증 없이 %s /api/config → 401이고 설정이 나오지 않는다', async method => {
        store.data.set(LEGACY_KEY, LEGACY)
        const r = await call(config, { method, body: { settings: { provider: 'openai' } } })
        expect(r.status).toBe(401)
        expect(r.body).toEqual({ error: expect.any(String), code: 'auth' })
        expect(store.data.has(CONFIG_KEY)).toBe(false)
        expect(store.data.get(LEGACY_KEY)).toEqual(LEGACY)
    })

    it('학생 토큰과 위조 토큰으로는 열리지 않는다', async () => {
        const student = await tokenFor('student')
        expect((await call(config, { method: 'GET', token: student })).status).toBe(401)
        const [h, , s] = student.split('.')
        const forged = `${h}.${btoa(JSON.stringify({ role: 'admin', exp: 9_999_999_999 }))}.${s}`
        expect((await call(config, { method: 'GET', token: forged })).status).toBe(401)
    })

    it('관리자 토큰은 1시간 뒤 못 쓴다', async () => {
        const token = await tokenFor('admin')
        expect((await call(config, { method: 'GET', token })).status).toBe(200)
        vi.setSystemTime(Date.now() + 61 * 60 * 1000)
        expect((await call(config, { method: 'GET', token })).status).toBe(401)
    })

    it('비밀번호를 바꾸면 전에 받은 토큰을 못 쓴다', async () => {
        const token = await tokenFor('admin')
        const useEnv = { ...env, ADMIN_PASSWORD: 'changed-password-1' }
        expect((await call(config, { method: 'GET', token, useEnv })).status).toBe(401)
    })

    it('다른 사이트에서 보낸 저장 요청은 막는다', async () => {
        const token = await tokenFor('admin')
        const r = await call(config, { token, origin: 'https://evil.example', body: { settings: {} } })
        expect(r.status).toBe(403)
    })
})

describe('API 키는 응답과 저장소 어디에도 없다', () => {
    it('예전 KV에 키가 남아 있어도 공개 응답과 관리자 응답에 나오지 않는다', async () => {
        store.data.set(LEGACY_KEY, LEGACY)
        const token = await tokenFor('admin')
        const responses = [
            await call(status, { method: 'GET' }),
            await call(health, { method: 'GET' }),
            await call(config, { method: 'GET', token }),
        ]
        for (const r of responses) {
            expect(r.text).not.toContain(LEAKED)
            expect(r.text).not.toContain('old-token')
            expect(r.text).not.toContain(env.CLAUDE_API_KEY)
        }
        expect(responses[2].body.legacyStored).toBe(true)
        expect(responses[2].body.keys).toEqual({ claude: true, openai: false })
    })

    it('공개 응답에는 허용한 값만 있다', async () => {
        const r = await call(status, { method: 'GET' })
        expect(Object.keys(r.body).sort()).toEqual(['aiName', 'evaluationRuns', 'open', 'rubrics'])
    })

    it('관리자가 저장하면 예전 칸을 지우고, 함께 보낸 키도 저장하지 않는다', async () => {
        store.data.set(LEGACY_KEY, LEGACY)
        const token = await tokenFor('admin')
        const settings = { provider: 'claude', evaluationRuns: 3, apiKey: LEAKED, apiKeys: { claude: LEAKED }, token: 'old-token' }
        const r = await call(config, { token, body: { settings } })
        expect(r.status).toBe(200)
        expect(store.data.has(LEGACY_KEY)).toBe(false)
        expect(Object.keys(store.data.get(CONFIG_KEY)).sort()).toEqual(['evaluationRuns', 'models', 'provider', 'rubrics'])
        expect(JSON.stringify([...store.data])).not.toContain(LEAKED)
        expect(r.text).not.toContain(LEAKED)
    })

    it('Gemini나 모르는 모델을 저장하려 하면 기본값으로 돌린다', async () => {
        const token = await tokenFor('admin')
        const r = await call(config, { token, body: { settings: { provider: 'gemini', models: { claude: 'x' } } } })
        expect(r.body.settings.provider).toBe('claude')
        expect(r.body.settings.models.claude).toMatch(/^claude-/)
    })
})

describe('로그인', () => {
    it.each(['admin', 'student'])('%s: 정해진 횟수를 넘겨 틀리면 맞는 값도 막고, 시간이 지나면 풀린다', async role => {
        const { perIp, windowSec } = LOGIN_LIMITS[role]
        const password = role === 'admin' ? env.ADMIN_PASSWORD : env.SECRET_API_PIN
        for (let i = 0; i < perIp; i++) {
            expect((await call(login, { body: { role, password: `wrong-${i}` } })).status).toBe(403)
        }
        expect((await call(login, { body: { role, password } })).status).toBe(429)
        expect((await call(login, { body: { role, password }, ip: '10.0.0.2' })).status).toBe(200)
        vi.setSystemTime(Date.now() + (windowSec + 1) * 1000)
        expect((await call(login, { body: { role, password } })).status).toBe(200)
    })

    it('맞게 넣은 횟수는 세지 않아 한 반이 주소 하나를 써도 막히지 않는다', async () => {
        for (let i = 0; i < 60; i++) {
            expect((await call(login, { body: { role: 'student', password: env.SECRET_API_PIN } })).status).toBe(200)
        }
    })

    it('PIN으로 관리자가 될 수 없다', async () => {
        expect((await call(login, { body: { role: 'admin', password: env.SECRET_API_PIN } })).status).toBe(403)
        expect((await call(login, { body: { role: '__proto__', password: 'x' } })).status).toBe(400)
    })

    it('저장소에 접속 주소를 그대로 남기지 않는다', async () => {
        await call(login, { body: { role: 'student', password: 'nope' }, ip: '203.0.113.77' })
        expect(JSON.stringify([...store.data])).not.toContain('203.0.113.77')
    })
})

describe('설정이 비면 닫힌다', () => {
    it.each(['JWT_SECRET', 'SECRET_API_PIN', 'ADMIN_PASSWORD'])('%s이 없으면 로그인, 설정, 평가가 503', async name => {
        const token = await tokenFor('admin')
        const useEnv = { ...env, [name]: undefined }
        expect((await call(login, { useEnv, body: { role: 'student', password: '' } })).status).toBe(503)
        expect((await call(config, { useEnv, method: 'GET', token })).status).toBe(503)
        expect((await call(evaluate, { useEnv, token, body: goodBody })).status).toBe(503)
        expect((await call(status, { useEnv, method: 'GET' })).body.open).toBe(false)
        expect(ai).not.toHaveBeenCalled()
    })

    it('짧은 값이나 PIN과 같은 관리자 비밀번호도 받지 않는다', async () => {
        for (const bad of [{ SECRET_API_PIN: '1234' }, { JWT_SECRET: 'short' }, { SECRET_API_PIN: env.ADMIN_PASSWORD }]) {
            const useEnv = { ...env, ...bad }
            expect((await call(login, { useEnv, body: { role: 'admin', password: useEnv.ADMIN_PASSWORD } })).status).toBe(503)
        }
    })

    it('AI 키가 없으면 평가를 닫는다', async () => {
        const token = await tokenFor('student')
        const r = await call(evaluate, { useEnv: { ...env, CLAUDE_API_KEY: '' }, token, body: goodBody })
        expect(r.status).toBe(503)
    })

    it('횟수를 셀 수 없으면 평가하지 않는다', async () => {
        const token = await tokenFor('student')
        store.incr = async () => { throw new Error('down') }
        expect((await call(evaluate, { token, body: goodBody })).status).toBe(503)
        expect(ai).not.toHaveBeenCalled()
    })
})

describe('평가', () => {
    it('토큰이 없으면 AI를 부르지 않는다', async () => {
        expect((await call(evaluate, { body: goodBody })).status).toBe(401)
        expect(ai).not.toHaveBeenCalled()
    })

    it('브라우저가 가리지 않고 보내도 서버가 가린 글만 AI로 보낸다', async () => {
        const r = await call(evaluate, { token: await tokenFor('student'), body: { ...goodBody, reflection: '김하늘, 학번 10203' } })
        expect(r.status).toBe(200)
        const sent = ai.mock.calls.map(([o]) => o.prompt + o.system).join('\n')
        for (const secret of ['김하늘', '하늘이', 'haneul@example.com', '010-1234-5678', '10203']) expect(sent).not.toContain(secret)
        for (const mark of ['[이름]', '[메일]', '[전화번호]', '[학번]']) expect(sent).toContain(mark)
        expect(r.body.masked).toMatchObject({ email: 1, phone: 1, studentId: 1 })
        expect(r.text).not.toContain('김하늘')
    })

    it('대화, 이름, 결과를 저장소와 기록에 남기지 않는다', async () => {
        const token = await tokenFor('student')
        const before = JSON.stringify([...store.data.keys()])
        await call(evaluate, { token, body: goodBody })
        ai.mockRejectedValueOnce(new Error(`오류 속 대화: ${CHAT}`))
        expect((await call(evaluate, { token, body: goodBody })).status).toBe(500)

        const stored = JSON.stringify([...store.data])
        const logged = JSON.stringify([console.log, console.warn, console.error].flatMap(f => f.mock.calls))
        for (const text of ['광합성', '김하늘', 'haneul', '010-1234']) {
            expect(stored).not.toContain(text)
            expect(logged).not.toContain(text)
        }
        expect(before).not.toContain('eval')
        expect([...store.data.values()].every(v => typeof v === 'number')).toBe(true)
    })

    it('너무 큰 요청은 413, 읽을 수 없는 요청은 400', async () => {
        const token = await tokenFor('student')
        expect((await call(evaluate, { token, raw: 'a'.repeat(1_600_001) })).status).toBe(413)
        expect((await call(evaluate, { token, raw: '{bad' })).status).toBe(400)
    })

    it('한 토큰으로 정해진 횟수까지만 평가한다', async () => {
        const token = await tokenFor('student')
        ai.mockRejectedValue(new AiError('ai_refused'))
        for (let i = 0; i < EVALUATE_LIMITS.perToken; i++) await call(evaluate, { token, body: goodBody })
        const r = await call(evaluate, { token, body: goodBody })
        expect(r.status).toBe(429)
        expect(r.headers['Retry-After']).toBeDefined()
    })

    it.each([['ai_timeout', 504], ['ai_refused', 422], ['ai_key', 503]])('AI 오류 %s는 쉬운 말로 알리고 점수를 만들지 않는다', async (code, expected) => {
        ai.mockRejectedValue(new AiError(code))
        const r = await call(evaluate, { token: await tokenFor('student'), body: goodBody })
        expect(r.status).toBe(expected)
        expect(r.body.result).toBeUndefined()
        expect(r.body.error).toMatch(/[가-힣]/)
    })
})

describe('루브릭 초안', () => {
    it('관리자만 만들 수 있고, 바로 저장하지 않는다', async () => {
        expect((await call(rubric, { token: await tokenFor('student'), body: { topic: '기후' } })).status).toBe(401)
        const r = await call(rubric, { token: await tokenFor('admin'), body: { topic: '기후' } })
        expect(r.status).toBe(200)
        expect(r.body.rubric.criteria.reduce((n, c) => n + c.weight, 0)).toBe(100)
        expect(store.data.has(CONFIG_KEY)).toBe(false)
    })
})
