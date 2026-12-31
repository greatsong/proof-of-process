import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../../App'
import { DEFAULT_RUBRIC } from '../../../shared/rubric.js'
import { DEFAULT_MODELS } from '../../../shared/models.js'

describe('관리자 화면', () => {
    it('로그인하기 전에는 설정을 부르지 않고, 저장할 때 키를 보내지 않으며, 토큰을 저장하지 않는다', async () => {
        const settings = { provider: 'claude', models: DEFAULT_MODELS, evaluationRuns: 1, rubrics: [DEFAULT_RUBRIC] }
        const calls = []
        vi.stubGlobal('fetch', vi.fn(async (url, options = {}) => {
            calls.push({ url, method: options.method, body: options.body, auth: options.headers?.Authorization })
            const body = {
                '/api/status': { open: true, aiName: 'Claude', evaluationRuns: 1, rubrics: [DEFAULT_RUBRIC] },
                '/api/login': { token: 'admin-token', expiresAt: 9_999_999_999 },
                '/api/config': {
                    settings: options.method === 'POST' ? JSON.parse(options.body).settings : settings,
                    keys: { claude: true, openai: false },
                    legacyStored: options.method !== 'POST',
                },
            }[url]
            return new Response(JSON.stringify(body))
        }))
        const user = userEvent.setup()
        render(<MemoryRouter initialEntries={['/admin']}><App /></MemoryRouter>)

        await user.type(await screen.findByLabelText('비밀번호'), 'some-password')
        expect(calls.some(c => c.url === '/api/config')).toBe(false)
        await user.click(screen.getByRole('button', { name: '로그인' }))

        expect(await screen.findByText(/예전 설정이 서버에 남아 있습니다/)).toBeInTheDocument()
        await user.selectOptions(screen.getByLabelText('평가 횟수'), '3')
        await user.click(screen.getByRole('button', { name: '저장' }))
        await screen.findByText('저장했습니다.')

        const saved = calls.find(c => c.url === '/api/config' && c.method === 'POST')
        expect(saved.auth).toBe('Bearer admin-token')
        expect(JSON.parse(saved.body).settings).toEqual({ ...settings, evaluationRuns: 3 })
        expect(screen.queryByLabelText(/API 키/)).toBeNull()
        expect(JSON.stringify([{ ...sessionStorage }, localStorage.setItem.mock.calls])).not.toContain('admin-token')
    })
})
