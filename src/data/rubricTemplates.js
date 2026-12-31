/**
 * 교과별 루브릭 템플릿
 *
 * 수준 설명은 모두 대화에서 볼 수 있는 행동으로 쓴다. 볼 기회가 없을 수 있는 항목은 설명에 그때를 적는다.
 */
import { DEFAULT_RUBRIC, ETHICS_CHECK } from '../../shared/rubric.js'

export const RUBRIC_TEMPLATES = [
    {
        ...DEFAULT_RUBRIC,
        id: 'template_general',
        name: 'AI와 함께 생각하고 확인하기',
        icon: '🤖',
    },
    {
        id: 'template_writing',
        name: '글쓰기에서 AI 쓰기',
        description: '국어, 영어, 사회 글쓰기에서 AI와 나눈 대화를 봅니다',
        icon: '✍️',
        ethicsCheck: ETHICS_CHECK,
        criteria: [
            {
                id: 'topic_development',
                name: '주제 좁히고 넓히기',
                description: 'AI와 이야기하며 글감을 스스로 좁히거나 다른 쪽에서 살폈는가',
                weight: 25,
                levels: [
                    { score: 5, description: '서로 다른 관점을 비교한 뒤, 하나를 고른 까닭과 내 관점을 말한다' },
                    { score: 4, description: 'AI가 말하지 않은 관점이나 내 경험을 더해 주제를 바꾸거나 좁힌다' },
                    { score: 3, description: 'AI가 낸 글감 가운데 하나를 짚어 더 묻는다' },
                    { score: 2, description: '글감을 달라고만 하고 받은 것을 그대로 고른다' },
                    { score: 1, description: '글감을 정하는 말 없이 글을 써 달라고 한다' },
                ],
            },
            {
                id: 'own_voice',
                name: '내 생각과 문장 넣기',
                description: '내 의견, 경험, 문장을 대화에 넣었는가. 완성한 글은 보지 않으니 대화에 드러난 것만 봅니다.',
                weight: 30,
                levels: [
                    { score: 5, description: '내가 쓴 글과 AI의 제안을 비교해, 지킬 문장과 바꿀 문장을 까닭과 함께 정한다' },
                    { score: 4, description: '내가 쓴 문장이나 문단을 보여 주고 어디를 봐 달라고 짚는다' },
                    { score: 3, description: '내 의견이나 경험을 말하고 글에 넣어 달라고 한다' },
                    { score: 2, description: '의견 없이 말투나 분량만 정해 준다' },
                    { score: 1, description: '생각이나 느낀 점까지 AI에게 만들어 달라고 한다' },
                ],
            },
            {
                id: 'revision_process',
                name: '의견 듣고 고치기',
                description: 'AI의 의견을 듣고 글을 고쳤는가. 글을 고치는 단계가 대화에 없었으면 알 수 없음으로 둡니다.',
                weight: 25,
                levels: [
                    { score: 5, description: '4점의 행동을 한 뒤, 고친 글이 나아졌는지 다시 살펴 말한다' },
                    { score: 4, description: '의견 가운데 받아들일 것과 받아들이지 않을 것을 가려 직접 고친다' },
                    { score: 3, description: '어느 부분을 왜 고칠지 짚어 묻는다' },
                    { score: 2, description: '고칠 곳을 짚지 않고 더 좋게 고쳐 달라고 한다' },
                    { score: 1, description: '의견을 받고도 살피는 말 없이 완성본을 달라고 한다' },
                ],
            },
            {
                id: 'source_verification',
                name: '자료 확인하기',
                description: 'AI가 말한 사실과 인용을 확인했는가. 확인할 사실이 없었으면 알 수 없음으로 둡니다. 다른 AI에게 물은 것은 직접 확인이 아닙니다.',
                weight: 20,
                levels: [
                    { score: 5, description: '직접 확인한 결과를 AI의 말과 비교해 쓸 것과 뺄 것을 정한다' },
                    { score: 4, description: '원래 자료를 직접 찾아보고 무엇에서 무엇을 확인했는지 말한다' },
                    { score: 3, description: '의심되는 곳을 짚어 까닭을 말하거나, 어디서 확인할지 말한다' },
                    { score: 2, description: '출처가 어디인지, 맞는지 AI에게 묻기만 한다' },
                    { score: 1, description: '사실이나 인용을 확인하는 말 없이 글에 넣는다' },
                ],
            },
        ],
    },
    {
        id: 'template_science',
        name: '과학 탐구에서 AI 쓰기',
        description: '실험 설계, 자료 분석, 보고서 쓰기에서 AI와 나눈 대화를 봅니다',
        icon: '🔬',
        ethicsCheck: ETHICS_CHECK,
        criteria: [
            {
                id: 'hypothesis',
                name: '가설과 실험 정하기',
                description: '가설과 실험 방법을 스스로 생각하고 다듬었는가',
                weight: 25,
                levels: [
                    { score: 5, description: '4점의 행동에 더해, 결과가 어떻게 나오면 가설이 틀린 것인지 말한다' },
                    { score: 4, description: '내 가설을 말하고, 바꿀 조건과 같게 둘 조건을 정한다' },
                    { score: 3, description: '내 가설이나 실험 방법을 말하고 고칠 점을 묻는다' },
                    { score: 2, description: '주제만 주고 가설이나 실험 방법을 만들어 달라고 한다' },
                    { score: 1, description: '탐구 방법에 대한 말 없이 결론만 달라고 한다' },
                ],
            },
            {
                id: 'data_analysis',
                name: '자료 살피기',
                description: '실험이나 조사 자료를 스스로 살폈는가. 자료를 다루는 단계가 대화에 없었으면 알 수 없음으로 둡니다.',
                weight: 25,
                levels: [
                    { score: 5, description: '4점의 행동에 더해, 튀는 값이나 적은 자료처럼 결과를 다르게 볼 수 있는 까닭을 말한다' },
                    { score: 4, description: '직접 계산하거나 그린 결과를 말하고, 거기서 읽은 것을 설명한다' },
                    { score: 3, description: '내 자료를 보여 주고 특정한 값이나 분석 방법을 묻는다' },
                    { score: 2, description: '자료를 주고 분석해 달라고만 한다' },
                    { score: 1, description: '자료를 보여 주거나 살피는 말 없이 결론을 달라고 한다' },
                ],
            },
            {
                id: 'scientific_reasoning',
                name: '근거로 따지기',
                description: 'AI의 설명을 과학적 근거로 따져 보았는가. 다른 AI에게 물은 것은 직접 확인이 아닙니다.',
                weight: 30,
                levels: [
                    { score: 5, description: '자료, 계산, 실험으로 확인한 결과를 AI의 설명과 비교해 어디까지 믿을 수 있는지 말한다' },
                    { score: 4, description: '배운 원리나 내 자료를 들어 AI의 설명이 맞거나 틀린 까닭을 말한다' },
                    { score: 3, description: '설명에서 이상한 곳을 짚거나 까닭을 묻는다' },
                    { score: 2, description: '맞는지, 출처가 어디인지 묻기만 한다' },
                    { score: 1, description: '설명을 살피는 말 없이 받아들인다' },
                ],
            },
            {
                id: 'report_quality',
                name: '보고서에 내 탐구 담기',
                description: '보고서를 쓰며 내가 한 탐구를 중심에 두었는가. 보고서를 쓰는 단계가 대화에 없었으면 알 수 없음으로 둡니다.',
                weight: 20,
                levels: [
                    { score: 5, description: 'AI의 제안과 내가 한 탐구를 비교해, 실제로 한 것만 남기고 한계까지 적는다' },
                    { score: 4, description: '내가 쓴 글을 보여 주고 근거가 약한 곳을 짚어 고친다' },
                    { score: 3, description: '내가 한 과정과 결과를 알려 주고 정리하는 방법을 묻는다' },
                    { score: 2, description: '결과만 주고 보고서를 써 달라고 한다' },
                    { score: 1, description: '하지 않은 과정이나 결과까지 만들어 달라고 한다' },
                ],
            },
        ],
    },
    {
        id: 'template_coding',
        name: '코딩에서 AI 쓰기',
        description: '프로그램을 만들며 AI와 나눈 대화를 봅니다',
        icon: '💻',
        ethicsCheck: ETHICS_CHECK,
        criteria: [
            {
                id: 'problem_decomposition',
                name: '문제 나누기',
                description: '만들 것을 작은 일로 나누어 물었는가',
                weight: 25,
                levels: [
                    { score: 5, description: '4점의 행동에 더해, 앞 단계가 되는지 확인하고 다음 단계로 간다' },
                    { score: 4, description: '할 일을 스스로 나누어 말하고, 지금 할 부분의 입력과 결과를 알린다' },
                    { score: 3, description: '한 부분을 짚어 어떻게 만들지 묻는다' },
                    { score: 2, description: '만들 것의 기능을 말하지만 나누지 않고 한꺼번에 달라고 한다' },
                    { score: 1, description: '무엇을 만들지만 말하고 전체 코드를 달라고 한다' },
                ],
            },
            {
                id: 'code_understanding',
                name: '코드 이해하기',
                description: '받은 코드를 이해했는지 스스로 살폈는가. 코드를 받은 적이 없으면 알 수 없음으로 둡니다.',
                weight: 30,
                levels: [
                    { score: 5, description: '값이나 조건을 바꾸면 어떻게 될지 먼저 짐작하고, 실행한 결과와 비교한다' },
                    { score: 4, description: '코드가 하는 일을 내 말로 설명하고 맞는지 살핀다' },
                    { score: 3, description: '특정한 줄이나 함수를 짚어 뜻을 묻는다' },
                    { score: 2, description: '코드 전체를 설명해 달라고만 한다' },
                    { score: 1, description: '코드에 대한 말 없이 다음 코드를 달라고 한다' },
                ],
            },
            {
                id: 'debugging',
                name: '오류 찾기',
                description: '오류가 났을 때 원인을 찾아갔는가. 오류가 난 적이 없으면 알 수 없음으로 둡니다.',
                weight: 25,
                levels: [
                    { score: 5, description: '원인을 짐작해 하나씩 바꿔 실행하고, 무엇이 원인이었는지 결과로 말한다' },
                    { score: 4, description: '오류 내용과 함께 내가 해 본 것이나 짐작한 원인을 말한다' },
                    { score: 3, description: '오류 내용과 오류가 난 곳을 알려 준다' },
                    { score: 2, description: '오류 내용 없이 안 된다고만 한다' },
                    { score: 1, description: '오류를 살피는 말 없이 코드를 새로 달라고 한다' },
                ],
            },
            {
                id: 'code_improvement',
                name: '코드 고쳐 쓰기',
                description: '돌아가는 코드를 스스로 살펴 더 낫게 바꾸었는가. 코드가 돌아가기 전에 대화가 끝났으면 알 수 없음으로 둡니다.',
                weight: 20,
                levels: [
                    { score: 5, description: '4점의 행동을 한 뒤, 바꾸기 전과 후를 실행해 비교한 결과를 말한다' },
                    { score: 4, description: '고칠 곳을 스스로 짚고 까닭에 맞게 바꾸거나 바꿔 달라고 한다' },
                    { score: 3, description: '더 나은 방법이 있는지 한 부분을 짚어 묻는다' },
                    { score: 2, description: '짚는 곳 없이 더 좋게 바꿔 달라고 한다' },
                    { score: 1, description: '돌아가는 코드를 받고 살피는 말 없이 끝낸다' },
                ],
            },
        ],
    },
]

/**
 * 템플릿 ID로 템플릿 찾기
 */
export function getTemplateById(id) {
    return RUBRIC_TEMPLATES.find(t => t.id === id)
}
