/**
 * 루브릭 기본값과 검증 (브라우저, 서버 공용)
 */

export const DEFAULT_RUBRIC = {
    id: 'default',
    name: 'AI 활용 역량 평가 (기본)',
    criteria: [
        {
            id: 'clarity',
            name: '질문의 명확성',
            description: '프롬프트가 명확하고 구체적인가',
            weight: 20,
            levels: [
                { score: 5, description: '매우 명확하고 구체적이며 맥락 정보가 충분함' },
                { score: 4, description: '대체로 명확하고 이해 가능함' },
                { score: 3, description: '기본적인 의도는 파악 가능하나 모호한 부분 있음' },
                { score: 2, description: '불분명하여 해석이 필요함' },
                { score: 1, description: '매우 모호하고 불분명함' }
            ]
        },
        {
            id: 'iteration',
            name: '반복적 개선',
            description: 'AI 응답을 바탕으로 질문을 개선하고 발전시켰는가',
            weight: 25,
            levels: [
                { score: 5, description: '응답을 분석하고 체계적으로 질문을 발전시킴' },
                { score: 4, description: '응답을 참고하여 후속 질문을 개선함' },
                { score: 3, description: '일부 개선 시도가 있음' },
                { score: 2, description: '개선 시도가 미흡함' },
                { score: 1, description: '반복적 개선이 없음' }
            ]
        },
        {
            id: 'critical',
            name: '비판적 사고',
            description: 'AI 응답을 비판적으로 검토하고 검증했는가',
            weight: 25,
            levels: [
                { score: 5, description: 'AI 응답의 한계를 인식하고 검증/수정함' },
                { score: 4, description: '응답의 정확성을 확인하려는 시도가 있음' },
                { score: 3, description: '일부 의문을 제기함' },
                { score: 2, description: '대부분 무비판적으로 수용' },
                { score: 1, description: '전혀 검증하지 않음' }
            ]
        },
        {
            id: 'application',
            name: '실제 적용',
            description: 'AI의 도움을 실제 문제 해결에 효과적으로 적용했는가',
            weight: 30,
            levels: [
                { score: 5, description: '창의적이고 효과적으로 문제를 해결함' },
                { score: 4, description: '문제 해결에 잘 활용함' },
                { score: 3, description: '어느 정도 활용함' },
                { score: 2, description: '활용이 미흡함' },
                { score: 1, description: '실제 적용이 없음' }
            ]
        }
    ]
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
            name: text(input.ethicsCheck.name, RUBRIC_LIMITS.name) || '윤리적 활용 확인',
            failCriteria,
        }
    }
    return { ok: true, rubric }
}

export function maxScoreOf(criterion) {
    return Math.max(...criterion.levels.map(l => l.score))
}
