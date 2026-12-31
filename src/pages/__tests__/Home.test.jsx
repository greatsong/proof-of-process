import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../../App'
import { evaluateConversation } from '../../../api/_lib/evaluation.js'
import { fakeAi } from '../../../scripts/devApi.js'
import { DEFAULT_RUBRIC } from '../../../shared/rubric.js'

const CHAT = '사용자: 나는 김하늘이야. 잔반이 왜 생기는지 알아볼 자료가 뭐가 있어? 메일은 haneul@example.com\n\nAI: 메뉴와 인원입니다.\n\n사용자: 근거가 있어?\n\nAI: 네.'
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status })
let requests

beforeEach(() => {
    sessionStorage.clear()
    window.history.replaceState(null, '', '/')
    requests = []
    vi.stubGlobal('fetch', vi.fn(async (url, options = {}) => {
        const body = options.body ? JSON.parse(options.body) : null
        requests.push({ url: String(url), body, headers: options.headers })
        if (url === '/api/status') return reply({ open: true, aiName: 'Claude (Anthropic)', evaluationRuns: 1, rubrics: [DEFAULT_RUBRIC] })
        if (url === '/api/login') {
            return body.password === '123456'
                ? reply({ token: 'student-token', expiresAt: Math.floor(Date.now() / 1000) + 3600 })
                : reply({ error: 'PIN이 맞지 않습니다.', code: 'wrong' }, 403)
        }
        if (url === '/api/evaluate') return reply(await evaluateConversation({ ...body, rubric: DEFAULT_RUBRIC, ask: fakeAi }))
        if (String(url).endsWith('/redeem')) {
            return reply({ conversation: { studentName: '김하늘' }, turns: [{ role: 'user', content: '나는 김하늘이야. 이 실험에서 온도를 왜 맞춰야 하는지 근거와 함께 알려 줘.' }, { role: 'ai', content: '효소 때문입니다.' }] })
        }
        throw new Error(`예상하지 못한 요청: ${url}`)
    }))
    vi.stubGlobal('confirm', () => true)
    vi.stubGlobal('alert', () => {})
})

const open = () => render(<MemoryRouter><App /></MemoryRouter>)

describe('붙여 넣기 → 가린 곳 확인 → 평가 → 결과', () => {
    it('가린 글만 보내고, 결과에 근거와 AI 안내를 보여 준다', async () => {
        const user = userEvent.setup()
        open()
        await user.click(await screen.findByRole('textbox', { name: /AI 채팅 내용/ }))
        await user.paste(CHAT)
        await user.click(screen.getByRole('button', { name: '확인하고 평가 시작' }))

        expect(screen.getByRole('status')).toHaveTextContent(/메일/)
        expect(screen.getByText(/모두 찾아내지는 못해요/)).toBeInTheDocument()
        await user.type(screen.getByLabelText('더 가릴 말'), '김하늘')
        expect(requests.some(r => r.url === '/api/evaluate')).toBe(false)

        await user.click(screen.getByRole('button', { name: '이대로 평가받기' }))
        await user.type(await screen.findByLabelText('PIN'), '000000')
        await user.click(screen.getByRole('button', { name: '확인' }))
        expect(await screen.findByText('PIN이 맞지 않습니다.')).toBeInTheDocument()
        await user.type(screen.getByLabelText('PIN'), '123456')
        await user.click(screen.getByRole('button', { name: '확인' }))

        expect(await screen.findByText(/최종 평가는 선생님이 합니다/, {}, { timeout: 4000 })).toBeInTheDocument()
        const sent = requests.find(r => r.url === '/api/evaluate')
        expect(sent.headers.Authorization).toBe('Bearer student-token')
        expect(sent.body.chatContent).toContain('[메일]')
        expect(sent.body.chatContent).not.toMatch(/haneul|김하늘/)
        expect(screen.getAllByText(/내 1번째 말/).length).toBeGreaterThan(0)

        // 점수만 남고 대화는 브라우저에 남지 않는다
        const saved = localStorage.getItem('ai-chat-eval-evaluationHistory')
        expect(saved).toContain('totalScore')
        expect(saved).not.toMatch(/잔반|메일/)

        await user.click(screen.getByRole('button', { name: '모두 지우기' }))
        expect(localStorage.getItem('ai-chat-eval-evaluationHistory')).toBeNull()
        expect(sessionStorage.length).toBe(0)
        expect(screen.getByRole('textbox', { name: /AI 채팅 내용/ })).toHaveValue('')
    }, 15_000)

    it('당곡 AI에서 온 대화는 이름을 가린 글만 탭에 두고, 이름은 가릴 말 칸에 넣는다', async () => {
        const user = userEvent.setup()
        window.history.replaceState(null, '', `/#import=${'a'.repeat(64)}`)
        open()
        await screen.findByText(/당곡 AI에서 대화를 가져왔어요/)
        expect(window.location.hash).toBe('')
        await waitFor(() => expect(sessionStorage.getItem('ai-chat-eval-imported-chat')).toContain('[이름]'))
        expect(JSON.stringify({ ...sessionStorage })).not.toContain('김하늘')

        await user.click(screen.getByRole('button', { name: '확인하고 평가 시작' }))
        expect(screen.getByLabelText('더 가릴 말')).toHaveValue('김하늘')
    })
})

describe('처리방침', () => {
    it('모든 화면 아래에서 열리고 열두 조와 모두 지우기가 있으며 빈칸이 없다', async () => {
        const user = userEvent.setup()
        open()
        await user.click(screen.getByRole('button', { name: '개인정보 처리방침' }))
        const dialog = screen.getByRole('dialog')
        for (let n = 1; n <= 12; n++) {
            expect(within(dialog).getByRole('heading', { name: new RegExp(`^제${n}조`) })).toBeInTheDocument()
        }
        expect(within(dialog).getByText(/'평가받기'를 누르면 그 대화와 이름/)).toBeInTheDocument()
        expect(within(dialog).getByRole('button', { name: /모두 지우기/ })).toBeInTheDocument()
        expect(dialog.textContent).not.toMatch(/\[[가-힣]/)
    })
})
