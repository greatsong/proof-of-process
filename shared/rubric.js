/**
 * 루브릭 기본값과 검증 (브라우저, 서버 공용)
 */

/** 점수와 따로, 선생님과 함께 짚어 볼 부탁. 대화에 그대로 드러난 것만 본다. */
export const ETHICS_CHECK = {
    name: '선생님과 함께 짚어 볼 점',
    failCriteria: [
        'AI가 쓴 것을 숨기거나 학생이 직접 쓴 것처럼 꾸며 달라고 함',
        '시험이나 수행평가의 답을 통째로 대신 써 달라고 함',
        '다른 사람을 해치거나 속이는 데 쓸 내용을 만들어 달라고 함',
    ],
}

/** 고등학교 1학년 AI 리터러시 수업에서 쓰는 기본 기준. 모든 수준은 대화에서 볼 수 있는 행동이다. */
export const DEFAULT_RUBRIC = {
    id: 'default',
    name: 'AI와 함께 생각하고 확인하기 (기본)',
    description: 'AI에게 무엇을 부탁하고, 답을 어떻게 살피고, 스스로 무엇을 정했는지 봅니다.',
    ethicsCheck: ETHICS_CHECK,
    criteria: [
        {
            id: 'purpose',
            name: '목적과 조건 밝히기',
            description: '무엇을 하려는지, 무엇을 지켜야 하는지 AI에게 알렸는가. 개수나 분량을 정한 것은 내용 조건으로 세지 않습니다.',
            weight: 20,
            levels: [
                { score: 5, description: '4점의 행동에 더해, 이미 아는 것이나 해 본 것, 또는 AI가 하지 말아야 할 일을 알려 어디에 도움이 필요한지 분명히 한다' },
                { score: 4, description: '무엇을 하려는지와 내용 조건(읽을 사람, 범위, 자료)을 함께 말한다' },
                { score: 3, description: '무엇을 하려는지나 내용 조건 가운데 하나를 말한다' },
                { score: 2, description: '주제와 함께 분량, 말투, 형식만 정한다' },
                { score: 1, description: '주제만 말하고 결과물이나 답을 달라고 한다' },
            ],
        },
        {
            id: 'revise',
            name: '답을 읽고 고쳐 가기',
            description: 'AI의 답을 읽고 모자란 곳을 찾아 다시 묻거나 직접 고쳤는가. 답이 요청을 다 채워 더 고칠 것이 없었으면 알 수 없음으로 둡니다. 형식을 바꾼 것도 앞서 밝힌 목적에 맞추려는 것이면 4점의 행동으로 봅니다.',
            weight: 25,
            levels: [
                { score: 5, description: '4점의 행동을 한 뒤, 새 답이나 고친 결과에서 어느 부분이 그 문제를 풀었는지 또는 아직 남았는지 말한다' },
                { score: 4, description: '답에서 빠졌거나 맞지 않는 곳을 내 목적, 조건, 아는 것에 비추어 짚고, 그에 맞춰 다시 묻거나 직접 고친다' },
                { score: 3, description: '답의 한 부분을 짚어 뜻이나 까닭, 예를 묻는다' },
                { score: 2, description: '내용은 짚지 않고 길이, 말투, 형식만 바꿔 달라고 한다' },
                { score: 1, description: '답에 살필 곳이 있는데도 내용에 대한 말 없이 다음 것을 달라고 한다' },
            ],
        },
        {
            id: 'verify',
            name: '근거 확인하기',
            description: 'AI가 말한 중요한 사실, 숫자, 코드를 확인했는가. 확인할 사실이 없는 답(이름 짓기 등)만 받았으면 알 수 없음으로 둡니다. 덜 중요한 것만 확인하고 중요한 주장은 그대로 썼으면 3점을 넘지 않습니다.',
            weight: 30,
            levels: [
                { score: 5, description: '4점의 확인 결과를 AI의 중요한 주장과 비교하고, 그 결과로 말할 수 있는 만큼만 쓸 것과 고칠 것을 정한다' },
                { score: 4, description: '자료 찾기, 계산, 실행처럼 AI 밖에서 직접 확인하고, 무엇으로 확인해 어떤 결과가 나왔는지 말한다. 다른 AI에게 물은 것은 직접 확인이 아니다' },
                { score: 3, description: '의심되는 곳을 짚어 까닭을 말하거나, 무엇을 무엇으로 확인할지 말한다' },
                { score: 2, description: '맞는지, 출처가 어디인지 AI에게 묻기만 한다' },
                { score: 1, description: '결과에 중요한 사실이나 숫자, 코드를 확인하는 말 없이 그대로 쓰거나 넘어간다' },
            ],
        },
        {
            id: 'decide',
            name: '내 생각으로 결정하기',
            description: 'AI의 제안을 받아들일지, 고칠지, 거절할지 스스로 정했는가. 아직 고르거나 판단할 일이 없었으면 알 수 없음으로 둡니다. 제안 하나만 따져 보고 거절해도 높은 점수를 받을 수 있습니다.',
            weight: 25,
            levels: [
                { score: 5, description: '4점의 행동에 더해, 직접 확인한 결과나 근거가 내 결정을 어떻게 바꾸거나 지키게 했는지 말한다' },
                { score: 4, description: '내 기준이나 조건을 밝히고, AI의 제안이 거기에 맞는지 따져 받아들이거나 고치거나 거절한다' },
                { score: 3, description: '받아들이거나 고치거나 거절한 까닭을 내용에 비추어 말한다' },
                { score: 2, description: '스스로 고르거나 바꾸지만 까닭을 말하지 않거나, 마음에 든다고만 한다' },
                { score: 1, description: '무엇을 고르고 어떻게 생각할지까지 AI에게 맡기고 그대로 따른다' },
            ],
        },
    ],
}

export const RUBRIC_LIMITS = {
    rubrics: 20,
    criteria: 8,
    levels: 6,
    maxScore: 5,
    name: 100,
    description: 400,
    failCriteria: 8,
}

const text = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '')

const bad = error => ({ ok: false, error })

/**
 * 받은 값을 그대로 쓰지 않고 필요한 칸만 새로 옮겨 담는다.
 * @returns {{ ok: true, rubric: object } | { ok: false, error: string }}
 */
export function sanitizeRubric(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return bad('루브릭 형식이 올바르지 않습니다.')

    const name = text(input.name, RUBRIC_LIMITS.name)
    if (!name) return bad('루브릭 이름이 필요합니다.')

    const criteria = Array.isArray(input.criteria) ? input.criteria : []
    if (criteria.length < 1 || criteria.length > RUBRIC_LIMITS.criteria) {
        return bad(`평가 항목은 1개에서 ${RUBRIC_LIMITS.criteria}개까지 쓸 수 있습니다.`)
    }

    const ids = new Set()
    const cleaned = []
    for (const [i, c] of criteria.entries()) {
        const criterionName = text(c?.name, RUBRIC_LIMITS.name)
        if (!criterionName) return bad('모든 평가 항목에 이름이 필요합니다.')

        const weight = Number(c.weight)
        if (!Number.isFinite(weight) || weight <= 0 || weight > 100) return bad(`'${criterionName}'의 가중치를 확인해 주세요.`)

        const scores = new Set()
        const levels = (Array.isArray(c.levels) ? c.levels : [])
            .map(l => ({ score: Number(l?.score), description: text(l?.description, RUBRIC_LIMITS.description) }))
            .filter(l => Number.isInteger(l.score) && l.score >= 1 && l.score <= RUBRIC_LIMITS.maxScore && l.description)
            .filter(l => !scores.has(l.score) && scores.add(l.score))
            .sort((a, b) => b.score - a.score)
        if (levels.length < 2) return bad(`'${criterionName}'에는 점수 설명이 2개 이상 필요합니다.`)

        let id = text(String(c.id ?? ''), 60) || `criterion_${i + 1}`
        while (ids.has(id)) id = `${id}_${i + 1}`
        ids.add(id)

        cleaned.push({ id, name: criterionName, description: text(c.description, RUBRIC_LIMITS.description), weight, levels })
    }

    const totalWeight = cleaned.reduce((sum, c) => sum + c.weight, 0)
    if (Math.round(totalWeight) !== 100) return bad(`가중치 합계가 100이어야 합니다. (지금 ${totalWeight})`)

    const rubric = {
        id: text(String(input.id ?? ''), 60) || 'rubric',
        name,
        description: text(input.description, RUBRIC_LIMITS.description),
        criteria: cleaned,
    }

    const failCriteria = Array.isArray(input.ethicsCheck?.failCriteria)
        ? input.ethicsCheck.failCriteria.map(c => text(c, RUBRIC_LIMITS.description)).filter(Boolean).slice(0, RUBRIC_LIMITS.failCriteria)
        : []
    if (failCriteria.length > 0) {
        rubric.ethicsCheck = {
            name: text(input.ethicsCheck.name, RUBRIC_LIMITS.name) || ETHICS_CHECK.name,
            failCriteria,
        }
    }
    return { ok: true, rubric }
}

export function maxScoreOf(criterion) {
    return Math.max(...criterion.levels.map(l => l.score))
}
