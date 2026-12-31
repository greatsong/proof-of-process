import { describe, it, expect } from 'vitest'
import { validateEvaluateRequest, MIN_CHAT_LEN, MAX_CHAT_LEN, MAX_REFLECTION_LEN } from '../validation.js'
import { DEFAULT_RUBRIC } from '../../../shared/rubric.js'

const chatContent = '사용자: '.padEnd(MIN_CHAT_LEN + 10, '가')
const student = { rubrics: [DEFAULT_RUBRIC], allowCustomRubric: false }
const admin = { rubrics: [DEFAULT_RUBRIC], allowCustomRubric: true }
const ok = { chatContent, rubricId: DEFAULT_RUBRIC.id }

const refused = (body, context = student) => {
    const r = validateEvaluateRequest(body, context)
    expect(r.ok).toBe(false)
    expect(r.status).toBe(400)
    return r.error
}

describe('validateEvaluateRequest', () => {
    it('정상 요청은 통과하고 서버의 루브릭을 쓴다', () => {
        const r = validateEvaluateRequest({ ...ok, names: '홍길동, 김철수' }, student)
        expect(r.ok).toBe(true)
        expect(r.data).toEqual({ chatContent, reflection: '', names: ['홍길동', '김철수'], rubric: DEFAULT_RUBRIC })
    })

    it.each([[undefined], [''], ['   \n\t  '], [123]])('대화가 %j이면 거절', value => {
        refused({ ...ok, chatContent: value })
    })

    it('너무 짧거나 긴 대화는 거절', () => {
        expect(refused({ ...ok, chatContent: '짧음' })).toMatch(/짧/)
        expect(refused({ ...ok, chatContent: 'a'.repeat(MAX_CHAT_LEN + 1) })).toMatch(/깁/)
    })

    it('덧붙인 설명이 너무 길면 거절', () => {
        refused({ ...ok, reflection: '가'.repeat(MAX_REFLECTION_LEN + 1) })
    })

    it('없는 루브릭은 거절', () => {
        refused({ chatContent, rubricId: 'nope' })
    })

    it('학생은 루브릭을 직접 만들어 보낼 수 없고 관리자는 할 수 있다', () => {
        refused({ chatContent, rubric: DEFAULT_RUBRIC })
        expect(validateEvaluateRequest({ chatContent, rubric: DEFAULT_RUBRIC }, admin).ok).toBe(true)
        refused({ chatContent, rubric: { name: 'x', criteria: [] } }, admin)
    })

    it('모델이나 회사를 요청에서 바꿀 수 없다', () => {
        const { data } = validateEvaluateRequest({ ...ok, provider: 'x', model: 'y', apiKey: 'z' }, student)
        expect(Object.keys(data).sort()).toEqual(['chatContent', 'names', 'reflection', 'rubric'])
    })

    it('요청이 객체가 아니면 거절', () => {
        for (const body of [null, 'string', undefined, []]) refused(body)
    })
})
