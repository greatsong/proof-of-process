/**
 * 개인정보 가리기 (브라우저 미리보기와 서버가 같은 함수를 씀)
 *
 * 정해진 꼴만 찾는다. 모든 개인정보를 찾아내지는 못하므로
 * 화면에서도 '모두 찾아내지는 못해요'라고 알린다.
 */

export const MASK_LABELS = {
    email: '메일',
    phone: '전화번호',
    rrn: '주민번호',
    studentId: '학번',
    name: '이름',
    secret: '비밀 키',
}

export const MAX_NAMES = 30
export const MAX_NAME_LEN = 30

const SURNAMES = '김이박최정강조윤장임한오서신권황안송전홍유고문양손배백허남심노하곽성차주우구민류나진지엄채원천방공현함변염여추도소석선설마길연위표명기반라왕금옥육인맹제모탁국어은편용예경봉사부가복태목형피두감음빈동온호범좌팽승간상시갈'

// '저는 이과생입니다'처럼 이름이 아닌데 이름 꼴로 보이는 말
const NOT_NAMES = new Set([
    '이과생', '문과생', '전학생', '유학생', '신입생', '재학생', '지원자', '고등학', '한국인', '조장이', '반장이',
    '부반장', '주인공', '이야기', '전체가', '전원이', '모두가', '사용자', '개발자', '기획자', '초보자', '선생님', '학생이', '오늘은', '이용자',
])

const ENDINGS = '입니다|이에요|예요|이라고|라고|이고|이며|이야|야'

const mask = kind => `[${MASK_LABELS[kind]}]`

const RULES = [
    // sk-..., AIza..., ghp_... 같은 비밀 키
    ['secret', /(?<![A-Za-z0-9])(?:sk-[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|AKIA[A-Z0-9]{16})/g],
    ['email', /[A-Za-z0-9][A-Za-z0-9._%+-]*\s?@\s?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g],
    ['rrn', /(?<!\d)\d{6}\s?[-–]\s?[1-8]\d{6}(?!\d)/g],
    // 붙임표 없이 쓴 주민번호는 앞 여섯 자리가 날짜일 때만 가린다.
    ['rrn', /(?<!\d)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\s?[1-8]\d{6}(?!\d)/g],
    ['phone', /(?<![\d.])(?:\+?82[-.\s]?1[016789]|01[016789])[-.\s]{0,2}\d{3,4}[-.\s]{0,2}\d{4}(?!\d)/g],
    ['phone', /(?<![\d.])\(?0(?:2|[3-6][1-5]|70|50\d?)\)?[-.\s]\s?\d{3,4}[-.\s]\d{4}(?!\d)/g],
    // 02)123-4567, 0212345678처럼 붙여 쓴 지역 번호
    ['phone', /(?<![\d.])\(?0(?:2|[3-6][1-5]|70)\)\s?\d{3,4}[-.\s]?\d{4}(?!\d)/g],
    ['phone', /(?<![\d.])0(?:2|[3-6][1-5]|70)\d{7,8}(?!\d)/g],
    ['studentId', /(?<!\d)[1-3]\s*학년\s*\d{1,2}\s*반\s*\d{1,2}\s*번(?!째)/g],
    ['studentId', /(?<!\d)\d{1,2}\s*반\s*\d{1,2}\s*번(?!째)/g],
]

const LABELED_ID = /(학번|학생\s?번호)(\s*(?:은|는|이|가)?\s*[:：]?\s*)(\d{4,8})(?!\d)/g

// 학번 다섯 자리: 학년(1~3) 반(01~20) 번호(01~40). 단위가 붙거나 다른 글자와 이어진 수는 뺀다.
const BARE_ID = /(?<![\dA-Za-z_.,₩$#/=+*-])([1-3])(0[1-9]|1\d|20)(0[1-9]|[1-3]\d|40)(?![\dA-Za-z_%]|[.,/*-]\d|\s*(?:원|명|개|년|회|건|점|번째|자|줄|행|열|쪽|초|분|시간|미터|킬로|그램|달러|엔|km|kg|cm|mm|m²|g\b|m\b))/g

const PERSON = `([${SURNAMES}][가-힣]{2})`
const ID_WITH_NAME = new RegExp(`(\\[학번\\]\\s*)${PERSON}(?=(?:${ENDINGS})|[^가-힣]|$)`, 'g')
const CLASS_NAME = new RegExp(`([1-3]\\s*학년\\s*\\d{1,2}\\s*반\\s+)${PERSON}(?=(?:${ENDINGS})|[^가-힣]|$)`, 'g')
const LABELED_NAME = new RegExp(`((?:이름|성명|성함)\\s*[:：]\\s*)([${SURNAMES}][가-힣]{1,3}?)(?=(?:${ENDINGS})|[^가-힣]|$)`, 'g')
const MY_NAME = new RegExp(`((?:이름은|성함은|저는|나는|전|난)\\s+(?:\\[학번\\]\\s*)?(?:[가-힣]+(?:고|중|초|고등학교|중학교)\\s+)?)${PERSON}(?=(?:${ENDINGS}))`, 'g')

const escapeRegExp = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const FULL_NAME = new RegExp(`^[${SURNAMES}][가-힣]{2}$`)

/** '홍길동 김하늘'처럼 쉼표 없이 적은 온이름은 하나씩 나눈다. '김 하늘'은 한 이름으로 둔다. */
function splitFullNames(raw) {
    const words = raw.replace(/\d{4,8}/g, ' ').trim().split(/[\s\u200B]+/)
    return words.length > 1 && words.every(w => FULL_NAME.test(w)) ? words : [raw]
}

/** 쉼표나 줄바꿈으로 적은 이름 칸을 목록으로 바꾼다. */
export function parseNames(input) {
    const list = (Array.isArray(input) ? input : String(input ?? '').split(/[,，、\n/]+/))
        .flatMap(raw => (typeof raw === 'string' ? splitFullNames(raw.replace(/[()（）]/g, ' ')) : []))
    const seen = new Set()
    for (const raw of list) {
        // '20101 홍길동'처럼 학번이 붙어 오면 이름만 남긴다. 학번은 따로 가려진다.
        const name = raw.replace(/\d{4,8}/g, ' ').replace(/[\s\u200B]+/g, ' ').trim().slice(0, MAX_NAME_LEN)
        if (name.replace(/\s/g, '').length >= 2) seen.add(name)
        if (seen.size >= MAX_NAMES) break
    }
    return [...seen]
}

function namePatterns(name) {
    const compact = name.replace(/\s/g, '')
    if (/^[가-힣]+$/.test(compact)) {
        const spaced = [...compact].map(escapeRegExp).join('\\s?')
        const patterns = [compact.length >= 3
            ? new RegExp(spaced, 'g')
            : new RegExp(`(?<![가-힣])${spaced}`, 'g')]
        // 성을 뺀 부름말: 하늘아, 길동님
        if (compact.length === 3 && SURNAMES.includes(compact[0])) {
            patterns.push(new RegExp(`(?<![가-힣])${compact.slice(1)}(?=아(?![가-힣])|야(?![가-힣])|님|씨|\\s?학생)`, 'g'))
        }
        return patterns
    }
    const spaced = name.split(' ').map(escapeRegExp).join('\\s+')
    return [new RegExp(`(?<![A-Za-z0-9])${spaced}(?![A-Za-z0-9])`, 'gi')]
}

/**
 * @param {string} text
 * @param {{ names?: string|string[] }} [options]
 * @returns {{ text: string, counts: Record<string, number>, total: number, found: Array<{kind:string, original:string}> }}
 *   found 에는 가려진 원래 글자가 들어 있다. 브라우저 화면에만 쓰고 서버 응답이나 기록에 넣지 않는다.
 */
export function maskPersonalInfo(text, { names = [] } = {}) {
    let out = String(text ?? '').normalize('NFC')
        .replace(/[０-９＠－]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    const found = []
    const add = (kind, original) => {
        found.push({ kind, original: original.trim() })
        return mask(kind)
    }

    for (const [kind, pattern] of RULES) out = out.replace(pattern, m => add(kind, m))
    out = out.replace(LABELED_ID, (_, label, gap, id) => label + gap + add('studentId', id))
    // 0과 1로만 된 수는 이진수일 때가 많아 학번이라는 말이 있을 때만 가린다.
    out = out.replace(BARE_ID, m => (/^[01]+$/.test(m) ? m : add('studentId', m)))

    // 글에서 스스로 밝힌 이름은 다른 곳에 나와도 함께 가린다.
    const discovered = []
    const takeName = (m, before, name) => {
        if (NOT_NAMES.has(name)) return m
        if (name.length >= 3) discovered.push(name)
        return before + add('name', name)
    }
    out = out.replace(ID_WITH_NAME, takeName)
    out = out.replace(CLASS_NAME, takeName)
    out = out.replace(LABELED_NAME, takeName)
    out = out.replace(MY_NAME, takeName)

    for (const name of parseNames([...parseNames(names), ...discovered])) {
        for (const pattern of namePatterns(name)) out = out.replace(pattern, m => add('name', m))
    }

    const counts = {}
    for (const { kind } of found) counts[kind] = (counts[kind] || 0) + 1
    return { text: out, counts, total: found.length, found }
}

/** '메일 1개, 이름 3개'처럼 짧게 알려 주는 글 */
export function describeCounts(counts = {}) {
    return Object.keys(MASK_LABELS)
        .filter(kind => counts[kind] > 0)
        .map(kind => `${MASK_LABELS[kind]} ${counts[kind]}개`)
        .join(', ')
}

export function mergeCounts(...all) {
    const merged = {}
    for (const counts of all) {
        for (const [kind, n] of Object.entries(counts || {})) merged[kind] = (merged[kind] || 0) + n
    }
    return merged
}
