import { describe, it, expect } from 'vitest'
import {
    loadFromStorage,
    saveToStorage,
    removeFromStorage,
    clearAllStorage,
    removeRetiredKeys,
} from '../storage'

describe('storage', () => {
    describe('loadFromStorage', () => {
        it('존재하는 키 → JSON 파싱된 값 반환', () => {
            localStorage.setItem('ai-chat-eval-test', JSON.stringify({ a: 1 }))
            expect(loadFromStorage('test')).toEqual({ a: 1 })
        })

        it('존재하지 않는 키 → null', () => {
            expect(loadFromStorage('nonexistent')).toBeNull()
        })

        it('유효하지 않은 JSON → null', () => {
            localStorage.setItem('ai-chat-eval-bad', 'not-json{{{')
            expect(loadFromStorage('bad')).toBeNull()
        })
    })

    describe('saveToStorage', () => {
        it('정상 저장 → true', () => {
            const result = saveToStorage('key1', { hello: 'world' })
            expect(result).toBe(true)
            expect(localStorage.setItem).toHaveBeenCalledWith(
                'ai-chat-eval-key1',
                JSON.stringify({ hello: 'world' })
            )
        })

        it('저장 실패 시 → false', () => {
            localStorage.setItem.mockImplementationOnce(() => {
                throw new Error('QuotaExceeded')
            })
            expect(saveToStorage('fail', {})).toBe(false)
        })
    })

    describe('removeFromStorage', () => {
        it('존재하는 키 삭제 → true', () => {
            localStorage.setItem('ai-chat-eval-del', '"value"')
            expect(removeFromStorage('del')).toBe(true)
            expect(localStorage.removeItem).toHaveBeenCalledWith('ai-chat-eval-del')
        })
    })

    describe('clearAllStorage', () => {
        it('prefix가 붙은 키만 삭제, 다른 키는 보존', () => {
            localStorage.setItem('ai-chat-eval-a', '1')
            localStorage.setItem('ai-chat-eval-b', '2')
            localStorage.setItem('other-key', '3')

            clearAllStorage()

            expect(localStorage.getItem('ai-chat-eval-a')).toBeNull()
            expect(localStorage.getItem('ai-chat-eval-b')).toBeNull()
            expect(localStorage.getItem('other-key')).toBe('3')
        })

        it('sessionStorage에 있는 가져온 대화와 PIN 토큰도 지운다', () => {
            sessionStorage.setItem('ai-chat-eval-imported-chat', '"가져온 대화"')
            sessionStorage.setItem('ai-chat-eval-studentToken', '{}')
            sessionStorage.setItem('other-key', '3')

            expect(clearAllStorage()).toBe(true)

            expect(sessionStorage.getItem('ai-chat-eval-imported-chat')).toBeNull()
            expect(sessionStorage.getItem('ai-chat-eval-studentToken')).toBeNull()
            expect(sessionStorage.getItem('other-key')).toBe('3')
        })
    })

    it('removeRetiredKeys: 예전 판이 남긴 API 키와 비밀번호 해시를 지운다', () => {
        localStorage.setItem('ai-chat-eval-apiSettings', '{"apiKey":"x"}')
        localStorage.setItem('ai-chat-eval-adminPassword', '"hash"')
        localStorage.setItem('ai-chat-eval-evaluationHistory', '[]')
        removeRetiredKeys()
        expect(localStorage.getItem('ai-chat-eval-apiSettings')).toBeNull()
        expect(localStorage.getItem('ai-chat-eval-adminPassword')).toBeNull()
        expect(localStorage.getItem('ai-chat-eval-evaluationHistory')).toBe('[]')
    })
})
