/**
 * 대화 파일을 붙여 넣기 글로 바꾼다. 파일은 브라우저 안에서만 읽는다.
 */
import { turnsToCanonicalText } from './importChat'

const ROLES = { user: 'user', human: 'user', student: 'user', assistant: 'ai', ai: 'ai', model: 'ai', bot: 'ai' }

function contentText(content) {
    if (typeof content === 'string') return content
    if (Array.isArray(content)) return content.map(contentText).filter(Boolean).join('\n')
    if (content && typeof content === 'object') return contentText(content.text ?? content.parts ?? content.content ?? '')
    return ''
}

/** [{ role, content }] 꼴이나 { messages: [...] } 꼴이면 대화로, 아니면 null */
export function jsonToChatText(json) {
    const list = Array.isArray(json) ? json : json?.messages ?? json?.turns ?? json?.chat_messages
    if (!Array.isArray(list)) return null
    const turns = list
        .map(m => ({
            role: ROLES[String(m?.role ?? m?.sender ?? m?.author?.role ?? '').toLowerCase()],
            content: contentText(m?.content ?? m?.text),
        }))
        .filter(t => t.role && t.content.trim())
    return turns.length > 0 ? turnsToCanonicalText(turns) : null
}

export function htmlToText(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    doc.querySelectorAll('script, style, noscript, template').forEach(el => el.remove())
    doc.querySelectorAll('br').forEach(el => el.replaceWith('\n'))
    doc.querySelectorAll('p, div, li, h1, h2, h3, h4, pre, tr, section, article').forEach(el => el.append('\n'))
    return (doc.body?.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim()
}

export async function readChatFile(file) {
    const text = await file.text()
    const name = file.name.toLowerCase()
    if (name.endsWith('.json')) {
        try {
            return jsonToChatText(JSON.parse(text)) ?? text
        } catch {
            return text
        }
    }
    return /\.html?$/.test(name) ? htmlToText(text) : text
}
