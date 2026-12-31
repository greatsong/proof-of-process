/**
 * 서버에 저장하는 설정
 *
 * KV에는 아래에서 새로 만든 값만 들어간다.
 * 예전 칸(LEGACY_KEY)에는 API 키와 토큰이 섞여 있을 수 있어 읽어 쓰지 않고,
 * 관리자가 설정을 저장할 때 지운다. 칸을 나눈 까닭은 하나 더 있다.
 * 예전 배포 주소가 살아 있으면 누구나 예전 칸을 바꿀 수 있기 때문이다.
 */
import { kv } from '@vercel/kv'
import { DEFAULT_RUBRIC, RUBRIC_LIMITS, sanitizeRubric } from '../../shared/rubric.js'
import { DEFAULT_MODELS, MODEL_ALLOWLIST, PROVIDER_NAMES } from '../../shared/models.js'
import { HttpError } from './http.js'
import { missingSecrets } from './security.js'

export const CONFIG_KEY = 'PROOFAI_SETTINGS_V2'
export const LEGACY_KEY = 'AI_EVAL_GLOBAL_CONFIG'
const KEY_NAMES = { claude: 'CLAUDE_API_KEY', openai: 'OPENAI_API_KEY' }

export const apiKeyFor = (env, provider) => (env[KEY_NAMES[provider]] || '').trim()

/** 허용한 칸만 골라 새로 만든다. */
export function sanitizeSettings(input) {
    const raw = input && typeof input === 'object' ? input : {}
    const provider = Object.hasOwn(MODEL_ALLOWLIST, raw.provider) ? raw.provider : 'claude'
    const models = {}
    for (const [name, allowed] of Object.entries(MODEL_ALLOWLIST)) {
        models[name] = allowed.includes(raw.models?.[name]) ? raw.models[name] : DEFAULT_MODELS[name]
    }
    const rubrics = (Array.isArray(raw.rubrics) ? raw.rubrics : [])
        .slice(0, RUBRIC_LIMITS.rubrics)
        .map(sanitizeRubric)
        .filter(r => r.ok)
        .map(r => r.rubric)

    return {
        provider,
        models,
        evaluationRuns: Number(raw.evaluationRuns) >= 2 ? 3 : 1,
        rubrics: rubrics.length > 0 ? rubrics : [DEFAULT_RUBRIC],
    }
}

async function withStore(work, message) {
    try {
        return await work()
    } catch (error) {
        console.warn(`[settings] ${error?.name || 'Error'}`)
        throw new HttpError(503, 'store', message)
    }
}

const readKey = (store, key) => withStore(() => store.get(key), '설정을 불러오지 못했습니다. 조금 뒤에 다시 해 주세요.')

/** 예전 칸이 아직 남아 있는지만 알려 준다. 값은 돌려주지 않는다. */
export const hasLegacySettings = async (store = kv) => Boolean(await readKey(store, LEGACY_KEY))

export const loadSettings = async (store = kv) => sanitizeSettings(await readKey(store, CONFIG_KEY))

export async function saveSettings(input, store = kv) {
    if (Array.isArray(input?.rubrics) && input.rubrics.length > RUBRIC_LIMITS.rubrics) {
        throw new HttpError(400, 'rubric', `루브릭은 ${RUBRIC_LIMITS.rubrics}개까지 올릴 수 있습니다.`)
    }
    for (const rubric of Array.isArray(input?.rubrics) ? input.rubrics : []) {
        const checked = sanitizeRubric(rubric)
        if (!checked.ok) throw new HttpError(400, 'rubric', checked.error)
    }
    const settings = sanitizeSettings(input)
    await withStore(async () => {
        await store.set(CONFIG_KEY, settings)
        await store.del(LEGACY_KEY)
    }, '설정을 저장하지 못했습니다. 조금 뒤에 다시 해 주세요.')
    return settings
}

export const keyStatus = env => Object.fromEntries(
    Object.keys(KEY_NAMES).map(provider => [provider, apiKeyFor(env, provider) !== '']))

/** 로그인하지 않은 사람에게 보여도 되는 값만 담는다. */
export function publicStatus(settings, env) {
    return {
        open: missingSecrets(env).length === 0 && apiKeyFor(env, settings.provider) !== '',
        aiName: PROVIDER_NAMES[settings.provider],
        evaluationRuns: settings.evaluationRuns,
        rubrics: settings.rubrics,
    }
}
