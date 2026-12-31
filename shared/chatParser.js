/**
 * 붙여 넣은 글을 학생 말과 AI 말로 나누는 모듈 (브라우저와 서버가 함께 씀)
 *
 * 라벨을 두 묶음으로 나눈다.
 *  - 뚜렷한 라벨: 사용자, You, ChatGPT, 나의 말 등
 *  - 약한 라벨: H, A, 질문, 답변 등. AI 답 속의 보기("A: ...")와 헷갈리기 쉬워
 *    뚜렷한 라벨로 두 사람이 모두 잡히면 쓰지 않는다.
 */

const STRONG_LABELS = [
    [/^(?:You said|You|나의\s*말|사용자|User|Human|학생)\s*[:：]\s*/i, 'user'],
    [/^(?:ChatGPT|GPT(?:-[\w.]+)?|Claude|Gemini|Copilot|뤼튼|당곡\s*AI)(?:\s*(?:said|responded|의\s*말))?\s*[:：]\s*/i, 'ai'],
    [/^(?:Assistant|Bard|Google AI|AI)\s*[:：]\s*/i, 'ai'],
]

const WEAK_LABELS = [
    [/^(?:나|H|질문|나의?\s*질문|내\s*질문|Me|My question|Prompt)\s*[:：]\s*/i, 'user'],
    [/^(?:A|답변|AI\s*답변|응답|Response|Answer|Bot)\s*[:：]\s*/i, 'ai'],
]

/** 마크다운으로 내보낸 대화의 "## User", "**사용자:**" 꾸밈을 벗긴다. */
function undecorate(line) {
    return line
        .replace(/^(?:#{1,4}\s+|\*\*|__)/, '')
        .replace(/^([^:：*_]{1,20})(?:\*\*|__)\s*[:：]/, '$1:')
        .replace(/^([^:：*_]{1,20}[:：])\s*(?:\*\*|__)/, '$1')
}

function matchLabel(line, labels, decorated) {
    const trimmed = line.trim()
    if (!trimmed) return null
    const target = decorated ? undecorate(trimmed) : trimmed
    for (const [pattern, role] of labels) {
        const match = target.match(pattern)
        if (match) return { role, content: target.slice(match[0].length).trim() }
    }
    return null
}

function hasBothRoles(lines, labels, decorated) {
    const roles = new Set()
    for (const line of lines) {
        const hit = matchLabel(line, labels, decorated)
        if (hit) roles.add(hit.role)
        if (roles.size === 2) return true
    }
    return false
}

function splitTurns(lines, labels, decorated) {
    const turns = []
    let current = null

    for (const line of lines) {
        const start = matchLabel(line, labels, decorated)
        if (start) {
            if (current && current.content.trim()) turns.push(current)
            current = { role: start.role, content: start.content }
        } else if (current) {
            current.content += '\n' + line
        } else if (line.trim().length > 20 && turns.length === 0) {
            // 첫 라벨 앞에 나온 긴 글은 학생의 첫 질문으로 본다. 짧은 줄은 메뉴 글자로 보고 건너뛴다.
            current = { role: 'user', content: line.trim() }
        }
    }
    if (current && current.content.trim()) turns.push(current)

    return turns.map((t, i) => ({ role: t.role, content: t.content.trim(), turnIndex: i }))
}

/**
 * @param {string} rawText
 * @returns {{ turns: Array<{ role: 'user'|'ai', content: string, turnIndex: number }>, parsed: boolean }}
 */
export function parseChatContent(rawText) {
    if (!rawText || !rawText.trim()) return { turns: [], parsed: false }

    const lines = rawText.replace(/\r\n?/g, '\n').split('\n')
    const allLabels = [...STRONG_LABELS, ...WEAK_LABELS]

    let labels = allLabels
    let decorated = false
    if (hasBothRoles(lines, STRONG_LABELS, false)) labels = STRONG_LABELS
    else if (hasBothRoles(lines, STRONG_LABELS, true)) {
        labels = STRONG_LABELS
        decorated = true
    }

    const turns = splitTurns(lines, labels, decorated)
    const parsed = turns.length >= 2
        && turns.some(t => t.role === 'user')
        && turns.some(t => t.role === 'ai')

    return { turns, parsed }
}

/** 나눈 턴에서 횟수와 길이 통계를 낸다. */
export function analyzeTurns(turns) {
    if (!turns || turns.length === 0) return null

    const userTurns = turns.filter(t => t.role === 'user')
    const mean = list => Math.round(list.reduce((sum, t) => sum + t.content.length, 0) / list.length)

    const avgUserLength = userTurns.length > 0 ? mean(userTurns) : 0
    const half = Math.floor(userTurns.length / 2)
    const firstHalfAvg = half > 0 ? mean(userTurns.slice(0, half)) : avgUserLength
    const secondHalfAvg = half > 0 ? mean(userTurns.slice(half)) : avgUserLength
    const questionLengthGrowth = firstHalfAvg > 0
        ? Math.round(((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100)
        : 0

    return {
        totalTurns: turns.length,
        userTurns: userTurns.length,
        aiTurns: turns.length - userTurns.length,
        avgUserLength,
        questionLengthGrowth,
        firstHalfAvg,
        secondHalfAvg,
    }
}

/**
 * 역할마다 따로 번호를 매긴다.
 * 학생이 두 번 이어 말해도 번호가 겹치지 않고, AI 답은 바로 앞 학생 말과 같은 번호를 쓴다.
 */
export function numberTurns(turns) {
    let userNo = 0
    return turns.map(t => {
        if (t.role === 'user') userNo += 1
        return { ...t, no: Math.max(userNo, 1) }
    })
}

/** AI에게 보낼 때 쓰는 구조화된 글 */
export function turnsToStructuredText(turns) {
    return numberTurns(turns)
        .map(t => `${t.role === 'user' ? `[학생 턴 ${t.no}]` : `[AI 응답 ${t.no}]`}\n${t.content}`)
        .join('\n\n---\n\n')
}
