/**
 * run.mjs가 남긴 기록에서 수치를 뽑는다.
 *   node scripts/compare/summary.mjs <결과.json>
 */
import { readFileSync } from 'node:fs'
import { DIALOGUES } from './dialogues.js'
import { prepareChat } from '../../shared/prompt.js'
import { extractQuotes, locateStudentQuote } from '../../shared/evidenceVerifier.js'
import { DEFAULT_RUBRIC } from '../../shared/rubric.js'
import { synthesizeKRunResults } from '../../shared/synthesis.js'

const log = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const chats = Object.fromEntries(Object.entries(DIALOGUES).map(([k, v]) => [k, prepareChat(v, [])]))
const mean = a => a.reduce((x, y) => x + y, 0) / a.length
const sd = a => Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / (a.length - 1))
const inStudent = (quote, turn, name) => locateStudentQuote(quote, turn, chats[name]).ok

for (const version of ['before', 'after']) {
    let real = 0
    let all = 0
    for (const name of Object.keys(DIALOGUES)) {
        const runs = log.filter(e => e.version === version && e.name === name)
        const ok = runs.filter(e => !e.error)
        const totals = ok.map(e => e.total)
        for (const e of ok) {
            const quotes = version === 'before'
                ? e.criteria.flatMap(c => extractQuotes(c.evidence).map(q => [typeof q === 'string' ? q : q.quote ?? q.text]))
                : Object.values(e.raws[0].data.criteria).flatMap(c => c.evidence.map(q => [q.quote, q.turn]))
            all += quotes.length
            real += quotes.filter(([q, t]) => inStudent(q, t, name)).length
        }
        let median = ''
        if (version === 'after' && ok.length === 4) {
            const t = [0, 1, 2, 3].map(skip => synthesizeKRunResults(ok.filter((_, i) => i !== skip).map(e => ({ ...e, criteriaScores: e.criteria, totalScore: e.total, characteristics: [], suggestions: [] })), DEFAULT_RUBRIC).totalScore)
            median = ` 세 번 가운데값 ${Math.min(...t)}~${Math.max(...t)}`
        }
        console.log(version, name, `성공 ${ok.length}/${runs.length}`, totals.length
            ? `평균 ${mean(totals).toFixed(1)} 표준편차 ${sd(totals).toFixed(1)} 범위 ${Math.min(...totals)}~${Math.max(...totals)} 시간 ${(mean(ok.map(e => e.ms)) / 1000).toFixed(1)}초${median}`
            : runs[0]?.error, version === 'after' ? `뺀 지시문 ${ok[0]?.removedInstructions} 호출 ${ok.reduce((n, e) => n + e.raws.length, 0)}` : '')
    }
    console.log(version, `학생이 실제로 한 말인 인용 ${real}/${all} (${((real / all) * 100).toFixed(1)}%)`)
}
