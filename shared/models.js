/**
 * 쓸 수 있는 AI 모델 (2026-12-31 공식 문서에서 확인)
 *
 * 학생이 쓰는 앱이라 18세 미만 대상 앱에 쓸 수 없는 API는 넣지 않는다.
 */
export const PROVIDER_NAMES = {
    claude: 'Claude (Anthropic)',
    openai: 'GPT (OpenAI)',
}

export const MODEL_OPTIONS = {
    claude: [
        { value: 'claude-sonnet-5-6', label: 'Claude Sonnet 5.6 (기본)' },
        { value: 'claude-opus-5-6', label: 'Claude Opus 5.6 (비용 2배)' },
        { value: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (가장 쌈)' },
    ],
    openai: [
        { value: 'gpt-6.2-sol', label: 'GPT-6.2 Sol (기본)' },
        { value: 'gpt-6.1-terra', label: 'GPT-6.1 Terra' },
        { value: 'gpt-6-luna', label: 'GPT-6 Luna (가장 쌈)' },
    ],
}

export const MODEL_ALLOWLIST = Object.fromEntries(
    Object.entries(MODEL_OPTIONS).map(([provider, list]) => [provider, list.map(m => m.value)]))

export const DEFAULT_MODELS = Object.fromEntries(
    Object.entries(MODEL_OPTIONS).map(([provider, list]) => [provider, list[0].value]))
