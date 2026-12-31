/**
 * run.mjs가 남긴 기록을 대화마다 한 줄로 보여 준다.
 *   node scripts/compare/summary.mjs <결과.json>
 */
import { readFileSync } from 'node:fs'
import { DIALOGUES } from './dialogues.js'

const log = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const mean = a => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-')

for (const version of ['before', 'after']) {
    const all = log.filter(e => e.version === version && !e.error)
    if (all.length === 0) continue
    console.log(`\n[${version}]`)
    for (const name of Object.keys(DIALOGUES)) {
        const runs = all.filter(e => e.name === name)
        if (runs.length === 0) continue
        const rows = runs[0].criteria.map((_, k) => runs.map(r => r.criteria[k].score ?? '-').join(''))
        console.log(name.padEnd(9), runs[0].criteria.map((c, k) => `${c.name} ${rows[k]}`).join(' | '), `| 합 ${runs.map(r => r.total ?? '-').join(' ')}`)
    }
    const raws = all.flatMap(e => e.raws)
    console.log(`평가 ${all.length}번, 모델 호출 ${raws.length}번, 평가 한 번 평균 ${mean(all.map(e => e.ms / 1000))}초, 가장 오래 ${mean([Math.max(...all.map(e => e.ms / 1000))])}초, 쓴 양 평균 ${mean(raws.map(r => r.out || 0))}토큰`)
}
