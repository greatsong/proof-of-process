/**
 * 고치기 전과 후의 평가를 가상 대화로 재는 스크립트
 *
 *   node scripts/compare/run.mjs --before <예전 소스 폴더> --out <결과.json> [--repeat 4] [--cap 56] [--model 이름]
 *
 * 유료 API 대신 이 컴퓨터의 `claude -p`를 쓴다. 실제 학생 대화를 넣지 않는다.
 * 예전 소스 폴더는 `git archive <커밋> | tar -x -C <폴더>`로 만들고 node_modules를 이어 둔다.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { DIALOGUES } from './dialogues.js'

const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map(s => s.trim().split(/\s+/)))
const REPEAT = Number(args.repeat || 4)
const CAP = Number(args.cap || 56)
const MODEL = args.model || 'claude-sonnet-5-6'
const only = args.only ? args.only.split(',') : null

const cwd = mkdtempSync(join(tmpdir(), 'compare-'))
let calls = 0

function claude({ system, prompt, schema }) {
    if (calls >= CAP) throw new Error('call cap')
    calls += 1
    const started = Date.now()
    return new Promise((done, fail) => {
        const argv = ['-p', '--model', MODEL, '--effort', 'medium', '--system-prompt', system, '--tools', '',
            '--safe-mode', '--no-session-persistence', '--output-format', 'json']
        if (schema) argv.push('--json-schema', JSON.stringify(schema))
        const child = spawn('claude', argv, { cwd, stdio: ['pipe', 'pipe', 'pipe'] })
        let out = ''
        let err = ''
        child.stdout.on('data', d => { out += d })
        child.stderr.on('data', d => { err += d })
        child.on('close', () => {
            try {
                const data = JSON.parse(out)
                if (data.is_error) throw new Error(String(data.result).slice(0, 200))
                done({ text: data.result, structured: data.structured_output, ms: Date.now() - started, usage: data.usage })
            } catch (e) {
                fail(new Error(`claude: ${e.message} ${err.slice(0, 200)}`))
            }
        })
        child.stdin.end(prompt)
    })
}

const file = resolve(args.out)
const log = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
const save = entry => {
    log.push(entry)
    writeFileSync(file, JSON.stringify(log, null, 1))
    console.log(`${calls}회 ${entry.version} ${entry.name} #${entry.i} ${entry.error || entry.criteria.map(c => c.score ?? '-').join(' ')} 합 ${entry.total} ${entry.ms ?? ''}ms`)
}

// 예전 코드와 새 코드 모두 자기 폴더의 evaluateConversation과 기본 루브릭을 그대로 부른다.
const load = async root => ({
    ...await import(pathToFileURL(join(resolve(root), 'api/_lib/evaluation.js'))),
    ...await import(pathToFileURL(join(resolve(root), 'shared/rubric.js'))),
})
const code = { after: await load(fileURLToPath(new URL('../..', import.meta.url))) }
if (args.before) code.before = await load(args.before)

async function evaluate(version, name, i) {
    const { evaluateConversation, DEFAULT_RUBRIC } = code[version]
    const raws = []
    const started = Date.now()
    try {
        const { result, removedInstructions } = await evaluateConversation({
            chatContent: DIALOGUES[name],
            rubric: DEFAULT_RUBRIC,
            runs: 1,
            totalMs: 240_000,
            ask: async options => {
                const answer = await claude(options)
                raws.push({ ms: answer.ms, out: answer.usage?.output_tokens, data: answer.structured })
                return answer.structured
            },
        })
        save({ version, name, i, ms: Date.now() - started, total: result.totalScore, criteria: result.criteriaScores, result, removedInstructions, raws })
    } catch (e) {
        save({ version, name, i, error: e.message, raws })
    }
}

const jobs = []
for (let i = 1; i <= REPEAT; i++) {
    for (const name of Object.keys(DIALOGUES)) {
        if (only && !only.includes(name)) continue
        for (const version of Object.keys(code)) {
            if (args.version && args.version !== version) continue
            if (!log.some(e => e.version === version && e.name === name && e.i === i && !e.error)) jobs.push(() => evaluate(version, name, i))
        }
    }
}
await Promise.all(Array.from({ length: 4 }, async () => {
    while (jobs.length) await jobs.shift()()
}))
console.log(`모델 호출 ${calls}회`)
