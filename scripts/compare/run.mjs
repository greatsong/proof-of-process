/**
 * 고치기 전과 후의 평가를 가상 대화로 재는 스크립트
 *
 *   node scripts/compare/run.mjs --before <예전 소스 폴더> --out <결과.json> [--repeat 4] [--cap 56] [--model 이름]
 *
 * 유료 API 대신 이 컴퓨터의 `claude -p`를 쓴다. 실제 학생 대화를 넣지 않는다.
 * 예전 코드는 예전 프롬프트와 예전 판독기를, 새 코드는 api/_lib/evaluation.js를 그대로 부른다.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'
import { DIALOGUES } from './dialogues.js'
import { evaluateConversation } from '../../api/_lib/evaluation.js'
import { DEFAULT_RUBRIC } from '../../shared/rubric.js'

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
    console.log(`${calls}회 ${entry.version} ${entry.name} #${entry.i} ${entry.error || entry.total} ${entry.ms ?? ''}ms`)
}

// 예전 소스는 확장자 없는 import를 쓰므로 vite로 읽는다.
const vite = await createServer({ configFile: false, root: resolve(args.before), cacheDir: join(cwd, 'vite'), optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const old = {
    prompt: await vite.ssrLoadModule('/src/services/prompts.js'),
    parser: await vite.ssrLoadModule('/src/services/responseParser.js'),
    limit: await vite.ssrLoadModule('/api/_lib/validation.js'),
}
const oldSystem = readFileSync(join(resolve(args.before), 'api/evaluate.js'), 'utf8').match(/INTERACTION_MODE_SYSTEM_PROMPT = `([\s\S]*?)`;/)[1]

async function before(name, i) {
    const prompt = old.prompt.buildEvaluationPrompt(DIALOGUES[name], DEFAULT_RUBRIC, '')
    if (prompt.length > old.limit.MAX_PROMPT_LEN) return save({ version: 'before', name, i, error: `거절(${prompt.length}자)` })
    try {
        const { text, ms } = await claude({ system: oldSystem, prompt })
        const result = old.parser.parseEvaluationResponse(text, DEFAULT_RUBRIC)
        save({ version: 'before', name, i, ms, total: result.totalScore, grade: result.grade, criteria: result.criteriaScores, raw: text })
    } catch (e) {
        save({ version: 'before', name, i, error: e.message })
    }
}

async function after(name, i) {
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
                raws.push({ ms: answer.ms, data: answer.structured })
                return answer.structured
            },
        })
        save({ version: 'after', name, i, ms: Date.now() - started, total: result.totalScore, grade: result.grade, criteria: result.criteriaScores, removedInstructions, raws })
    } catch (e) {
        save({ version: 'after', name, i, error: e.message, raws })
    }
}

const jobs = []
for (let i = 1; i <= REPEAT; i++) {
    for (const name of Object.keys(DIALOGUES)) {
        if (only && !only.includes(name)) continue
        for (const [version, run] of [['before', before], ['after', after]]) {
            if (args.version && args.version !== version) continue
            if (!log.some(e => e.version === version && e.name === name && e.i === i && !e.error)) jobs.push(() => run(name, i))
        }
    }
}
await Promise.all(Array.from({ length: 4 }, async () => {
    while (jobs.length) await jobs.shift()()
}))
console.log(`모델 호출 ${calls}회`)
await vite.close()
