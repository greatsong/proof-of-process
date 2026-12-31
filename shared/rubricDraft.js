/**
 * 주제로 루브릭 초안 만들기 (ai-eval-v2에서 가져온 기능)
 */
import { sanitizeRubric } from './rubric.js'

export const RUBRIC_SYSTEM_PROMPT = `당신은 고등학교 선생님이 평가 루브릭을 짜는 일을 돕습니다. 학생이 AI와 나눈 대화를 읽고 생각의 과정을 평가하는 루브릭 초안을 만듭니다.

- 평가 항목은 4개이고 가중치 합은 100입니다.
- 항목마다 5점에서 1점까지 다섯 수준을 씁니다.
- 수준 설명은 대화 기록에서 눈으로 확인할 수 있는 학생의 행동으로 씁니다. '우수함'처럼 막연한 말은 쓰지 않습니다.
- 이웃한 두 수준은 무엇이 다른지 분명해야 합니다. 말한 횟수, 글의 길이, '더 자세히' 같은 정도로 나누지 않고 하는 행동이 달라지게 씁니다.
- AI에게 출처를 묻기만 한 것은 2점, 확인할 방법을 말한 것은 3점, 직접 확인한 결과를 말한 것은 4점, 그 결과로 무엇을 쓰고 고칠지 정한 것은 5점처럼 실제로 한 일이 클수록 높게 둡니다.
- 대화 밖에서 한 일이나 완성한 결과물을 봐야 아는 것은 항목으로 만들지 않습니다.
- 오류 고치기처럼 대화에 나오지 않을 수 있는 항목은 설명 끝에 "그런 일이 없었으면 알 수 없음으로 둡니다."라고 씁니다.
- 낮은 수준도 나무라지 않고 있는 그대로 씁니다.
- 결과물의 수준이나 AI 답의 수준이 아니라 학생이 묻고 살피고 고친 과정을 봅니다.`

export const buildRubricPrompt = topic => `수업 주제: ${topic}\n\n이 주제에 맞는 루브릭 초안을 한국어로 만들어 주세요.`

const LEVELS = [5, 4, 3, 2, 1]
const string = description => ({ type: 'string', description })
const object = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false })

const criterion = object({
    name: string('항목 이름, 12자 안팎'),
    description: string('무엇을 보는지 한 문장'),
    weight: { type: 'integer', enum: [10, 15, 20, 25, 30, 35, 40] },
    ...Object.fromEntries(LEVELS.map(n => [`level${n}`, string(`${n}점 설명`)])),
})

export const RUBRIC_SCHEMA = object({
    name: string('루브릭 이름'),
    description: string('한두 문장 설명'),
    c1: criterion,
    c2: criterion,
    c3: criterion,
    c4: criterion,
})

/** 가중치 합이 100이 아니면 비율을 지켜 맞춘 뒤 검증한다. */
export function toRubric(draft) {
    const items = ['c1', 'c2', 'c3', 'c4'].map(k => draft?.[k]).filter(Boolean)
    const total = items.reduce((sum, c) => sum + (Number(c.weight) || 0), 0)
    const weights = items.map(c => (total > 0 ? Math.round(((Number(c.weight) || 0) / total) * 20) * 5 : 0))
    if (weights.length > 0) weights[weights.indexOf(Math.max(...weights))] += 100 - weights.reduce((a, b) => a + b, 0)

    return sanitizeRubric({
        id: 'draft',
        name: draft?.name,
        description: draft?.description,
        criteria: items.map((c, i) => ({
            id: `c${i + 1}`,
            name: c.name,
            description: c.description,
            weight: weights[i],
            levels: LEVELS.map(n => ({ score: n, description: c[`level${n}`] })),
        })),
    })
}
