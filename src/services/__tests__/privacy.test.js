import { describe, it, expect } from 'vitest'
import { maskPersonalInfo, parseNames, describeCounts } from '../../../shared/privacy.js'
import { jsonToChatText, htmlToText } from '../readChatFile'
import { parseChatContent } from '../chatParser'

const mask = (text, names = []) => maskPersonalInfo(text, { names }).text

describe('개인정보 가리기', () => {
    it.each([
        ['내 메일은 a.b+c@school.hs.kr이야', '[메일]', 'school'],
        ['전화 010-1234-5678', '[전화번호]', '1234'],
        ['01012345678로 연락', '[전화번호]', '0101234'],
        ['+82 10 1234 5678', '[전화번호]', '1234'],
        ['집은 02-345-6789', '[전화번호]', '345'],
        ['070308-3123456', '[주민번호]', '070308'],
        ['1학년 2반 13번이야', '[학번]', '13번'],
        ['학번: 10213', '[학번]', '10213'],
        ['10213 과제입니다', '[학번]', '10213'],
        ['키는 sk-ant-abcdefghijklmnop1234', '[비밀 키]', 'abcdefgh'],
        ['이름: 홍길동', '[이름]', '홍길동'],
        ['0901013234567 이에요', '[주민번호]', '090101'],
        ['집 번호 0212345678', '[전화번호]', '0212'],
        ['집은 02)123-4567', '[전화번호]', '4567'],
        ['０１０-１２３４-５６７８', '[전화번호]', '5678'],
        ['2학년 3반 홍길동입니다', '[이름]', '홍길동'],
        ['저는 홍길동입니다', '[이름]', '홍길동'],
    ])('%s', (text, label, leaked) => {
        const out = mask(text)
        expect(out).toContain(label)
        expect(out).not.toContain(leaked)
    })

    it('적어 준 이름은 성을 뺀 꼴과 띄어 쓴 꼴까지 가린다', () => {
        const out = mask('김하늘이 말했다. 하늘아 안녕, 김 하늘', parseNames('김하늘'))
        expect(out).not.toMatch(/하늘/)
    })

    it('쉼표 없이 적거나 학번을 붙인 이름도 하나씩 가린다', () => {
        expect(parseNames('홍길동 김하늘, 박서준(20315)')).toEqual(['홍길동', '김하늘', '박서준'])
        expect(parseNames('김 하늘')).toEqual(['김 하늘'])
    })

    it.each(['2학년 3반 이야기를 썼다', '2026년 12월', '12345원', '점수는 95점', '나는 이과생이야', '3학년 과정', '1.21345', '버전 10.2.13'])(
        '개인정보가 아닌 글은 그대로 둔다: %s', text => expect(mask(text)).toBe(text))

    it('무엇을 몇 개 가렸는지 알려 준다', () => {
        expect(describeCounts(maskPersonalInfo('a@b.kr, c@d.kr, 010-1111-2222').counts)).toMatch(/메일.*2.*전화번호.*1/)
    })
})

describe('파일 읽기', () => {
    it('JSON 대화를 사용자와 AI의 말로 바꾼다', () => {
        const text = jsonToChatText({ messages: [{ role: 'user', content: '질문' }, { role: 'assistant', content: [{ type: 'text', text: '답' }] }] })
        expect(parseChatContent(text).turns.map(t => t.role)).toEqual(['user', 'ai'])
        expect(jsonToChatText({ a: 1 })).toBeNull()
    })

    it('HTML에서 글만 꺼내고 스크립트는 버린다', () => {
        expect(htmlToText('<p>사용자: 안녕</p><script>alert(1)</script><p>AI: 네</p>')).toBe('사용자: 안녕\nAI: 네')
    })
})
