/**
 * 브라우저 저장 유틸리티
 *
 * localStorage   : 점수 기록, 고른 루브릭
 * sessionStorage : 당곡 AI에서 가져온 대화(가린 것), PIN 확인 토큰. 탭을 닫으면 사라진다.
 */

export const STORAGE_PREFIX = 'ai-chat-eval-'

// 예전 판이 API 키, 토큰, 비밀번호 해시를 넣어 두던 칸
const RETIRED_KEYS = ['apiSettings', 'adminPassword']

function makeStore(area) {
    return {
        load(key) {
            try {
                const item = area().getItem(STORAGE_PREFIX + key)
                return item === null ? null : JSON.parse(item)
            } catch {
                console.error(`저장된 값을 읽지 못함: ${key}`)
                return null
            }
        },
        save(key, data) {
            try {
                area().setItem(STORAGE_PREFIX + key, JSON.stringify(data))
                return true
            } catch {
                console.error(`저장하지 못함: ${key}`)
                return false
            }
        },
        remove(key) {
            try {
                area().removeItem(STORAGE_PREFIX + key)
                return true
            } catch {
                return false
            }
        },
    }
}

const local = makeStore(() => localStorage)
export const session = makeStore(() => sessionStorage)

export const loadFromStorage = local.load
export const saveToStorage = local.save
export const removeFromStorage = local.remove

function clearArea(area) {
    for (const key of Object.keys(area)) {
        if (key.startsWith(STORAGE_PREFIX)) area.removeItem(key)
    }
}

/** 이 앱이 브라우저에 남긴 것을 두 저장소에서 모두 지운다. */
export function clearAllStorage() {
    let ok = true
    for (const area of [() => localStorage, () => sessionStorage]) {
        try {
            clearArea(area())
        } catch {
            ok = false
        }
    }
    return ok
}

/** 예전 판이 남긴 키와 토큰을 앱이 열릴 때 지운다. */
export function removeRetiredKeys() {
    RETIRED_KEYS.forEach(removeFromStorage)
}
