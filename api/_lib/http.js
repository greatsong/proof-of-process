/**
 * Vercel Node 함수와 시험이 함께 쓰는 얇은 HTTP 층
 *
 * 처리 함수는 (request) => response 꼴의 순수 함수로 두고,
 * 여기서만 Node 요청과 응답으로 바꾼다.
 */

export class HttpError extends Error {
    constructor(status, code, message, headers = {}) {
        super(message)
        this.name = 'HttpError'
        this.status = status
        this.code = code
        this.headers = headers
    }
}

export const json = (status, body, headers = {}) => ({ status, body, headers })

function readRaw(req, limit) {
    return new Promise((resolve, reject) => {
        const chunks = []
        let size = 0
        req.on('data', chunk => {
            size += chunk.length
            if (size > limit) {
                reject(new HttpError(413, 'too_large', '보낸 글이 너무 깁니다.'))
                req.removeAllListeners('data')
                req.resume()
                return
            }
            chunks.push(chunk)
        })
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
        req.on('error', () => reject(new HttpError(400, 'bad_request', '요청을 읽지 못했습니다.')))
    })
}

async function readJson(req, limit) {
    if (Number(req.headers['content-length'] || 0) > limit) {
        throw new HttpError(413, 'too_large', '보낸 글이 너무 깁니다.')
    }
    // Vercel은 본문을 미리 읽어 req.body에 넣어 준다.
    let raw
    try {
        raw = req.body !== undefined ? req.body : await readRaw(req, limit)
    } catch (error) {
        if (error instanceof HttpError) throw error
        throw new HttpError(400, 'bad_json', '요청 형식이 올바르지 않습니다.')
    }
    if (Buffer.isBuffer(raw)) raw = raw.toString('utf8')
    if (typeof raw !== 'string') {
        if (Buffer.byteLength(JSON.stringify(raw ?? null)) > limit) throw new HttpError(413, 'too_large', '보낸 글이 너무 깁니다.')
        return raw
    }
    if (Buffer.byteLength(raw) > limit) throw new HttpError(413, 'too_large', '보낸 글이 너무 깁니다.')
    try {
        return JSON.parse(raw)
    } catch {
        throw new HttpError(400, 'bad_json', '요청 형식이 올바르지 않습니다.')
    }
}

/** 접속 주소. Vercel이 채워 주는 값을 먼저 쓴다. */
function clientIp(req) {
    const header = name => String(req.headers[name] || '').split(',')[0].trim()
    return header('x-real-ip') || header('x-forwarded-for') || req.socket?.remoteAddress || 'unknown'
}

/**
 * @param {string} name       기록에 남길 이름
 * @param {{ methods: string[], maxBytes?: number }} options
 * @param {(request: object) => Promise<{status:number, body:object, headers?:object}>} handle
 */
export function nodeHandler(name, { methods, maxBytes = 10_000 }, handle) {
    return async (req, res) => {
        let result
        try {
            if (!methods.includes(req.method)) {
                throw new HttpError(405, 'method', '쓸 수 없는 요청입니다.', { Allow: methods.join(', ') })
            }
            result = await handle({
                method: req.method,
                header: key => req.headers[key.toLowerCase()] ?? null,
                ip: clientIp(req),
                json: () => readJson(req, maxBytes),
            })
        } catch (error) {
            if (error instanceof HttpError) {
                result = json(error.status, { error: error.message, code: error.code }, error.headers)
            } else {
                // 오류 내용에 대화 일부나 키가 섞일 수 있어 종류만 남긴다.
                console.error(`[${name}] ${error?.name || 'Error'}`)
                result = json(500, { error: '잠시 문제가 생겼습니다. 조금 뒤에 다시 해 주세요.', code: 'internal' })
            }
        }
        res.statusCode = result.status
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        for (const [key, value] of Object.entries(result.headers || {})) res.setHeader(key, value)
        res.end(JSON.stringify(result.body))
    }
}
