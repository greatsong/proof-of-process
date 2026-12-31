/**
 * 개발용 API. 운영과 같은 처리 함수에 메모리 저장소와 가짜 AI를 끼워 띄운다.
 * `vite`(개발 서버)에서만 쓰이고 빌드에는 들어가지 않는다.
 */
import { readFileSync } from 'node:fs'
import { createHandler as status } from '../api/status.js'
import { createHandler as health } from '../api/health.js'
import { createHandler as login } from '../api/login.js'
import { createHandler as config } from '../api/config.js'
import { createHandler as evaluate } from '../api/evaluate.js'
import { createHandler as rubric } from '../api/rubric.js'

// 이 컴퓨터 안에서만 쓰는 시험값
export const DEV_ENV = {
    JWT_SECRET: 'local-development-only-secret-0123456789',
    SECRET_API_PIN: '123456',
    ADMIN_PASSWORD: 'local-admin-123',
    CLAUDE_API_KEY: 'not-a-real-key',
}

export function memoryStore() {
    const data = new Map()
    const until = new Map()
    const alive = key => {
        if (until.has(key) && until.get(key) < Date.now()) {
            data.delete(key)
            until.delete(key)
        }
        return data.has(key)
    }
    const add = (key, n) => {
        const next = (alive(key) ? data.get(key) : 0) + n
        data.set(key, next)
        return next
    }
    return {
        data,
        get: async key => (alive(key) ? structuredClone(data.get(key)) : null),
        set: async (key, value) => { data.set(key, structuredClone(value)) },
        del: async key => (data.delete(key) ? 1 : 0),
        incr: async key => add(key, 1),
        decr: async key => add(key, -1),
        expire: async (key, sec) => { until.set(key, Date.now() + sec * 1000) },
        ttl: async key => (until.has(key) ? Math.ceil((until.get(key) - Date.now()) / 1000) : -1),
    }
}

/** 스키마 모양대로 답하는 가짜 AI. 근거는 보낸 글의 학생 말에서 그대로 가져온다. */
export async function fakeAi({ prompt, schema }) {
    await new Promise(resolve => setTimeout(resolve, 1_200))
    if (schema.properties.c1) {
        const level = n => `[개발용 예시] ${n}점 설명`
        const c = (name, weight) => ({ name, description: '[개발용 예시] 무엇을 보는지', weight, level5: level(5), level4: level(4), level3: level(3), level2: level(2), level1: level(1) })
        return { name: '[개발용 예시] 루브릭 초안', description: '', c1: c('질문하기', 25), c2: c('이어 묻기', 25), c3: c('확인하기', 25), c4: c('내 말로 쓰기', 25) }
    }
    const said = [...prompt.matchAll(/\[학생 턴 (\d+)\]\s*([^\n]+)/g)].map(m => ({ turn: Number(m[1]), quote: m[2].slice(0, 120) }))
    const scores = [4, 4, 3, 5, 3, 4, 2, 4]
    const criteria = Object.fromEntries(Object.keys(schema.properties.criteria.properties).map((key, i) => [key, {
        evidence: said.length > 0 ? [said[i % said.length]] : [],
        reason: said.length > 0 ? '[개발용 예시] 답에서 빠진 곳을 짚어 다시 물었어요. 다시 받은 답이 나아졌는지까지 말하면 한 단계 올라가요.' : '',
        // 학생 말이 하나뿐인 대화는 첫 항목만 채점해 '알 수 없음' 화면을 볼 수 있게 한다.
        canJudge: said.length > 1 || i === 0,
        score: scores[i % scores.length],
    }]))
    const best = said.at(-1) || { turn: 0, quote: '' }
    return {
        criteria,
        strength: { ...best, text: '[개발용 예시] AI의 답을 그대로 받지 않고 내 생각과 비교했어요.' },
        nextStep: '[개발용 예시] 답에 나온 숫자 하나를 골라 교과서에서 찾아보세요. 다르면 어느 쪽을 쓸지 까닭과 함께 적어 보세요.',
        needsCare: false,
        ethicsCheck: { result: 'pass', reason: '' },
    }
}

function mount(server) {
    const deps = { env: DEV_ENV, store: memoryStore(), call: fakeAi }
    const routes = { status, health, login, config, evaluate, rubric }
    for (const [name, create] of Object.entries(routes)) server.middlewares.use(`/api/${name}`, create(deps))
}

export function devApi() {
    return {
        name: 'dev-api',
        apply: 'serve',
        configureServer: mount,
        // `vite preview`는 빌드한 앱을 운영과 같은 보안 헤더로 띄운다.
        configurePreviewServer(server) {
            const { headers } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
            server.middlewares.use((req, res, next) => {
                for (const { key, value } of headers[0].headers) res.setHeader(key, value)
                next()
            })
            mount(server)
        },
    }
}
