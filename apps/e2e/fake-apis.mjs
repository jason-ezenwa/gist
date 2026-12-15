// Preloaded into the server process, so the stack runs with no real keys.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { AGENT_REPLY, OUTBOX_DIR, R2_BUCKET_URL, RECAP } from './e2e.constants.mjs'

const encoder = new TextEncoder()

// A Messages API answer with these content blocks.
function message(content, stopReason) {
  return HttpResponse.json({
    id: 'msg_e2e',
    type: 'message',
    role: 'assistant',
    model: 'e2e',
    content,
    stop_reason: stopReason,
    stop_sequence: null,
    usage: { input_tokens: 10, output_tokens: 20 },
  })
}

// A structured answer, whether the SDK asked for it through its json tool or as JSON text.
function structured(value, body) {
  return body.tools?.some((tool) => tool.name === 'json')
    ? message([{ type: 'tool_use', id: 'toolu_json', name: 'json', input: value }], 'tool_use')
    : message([{ type: 'text', text: JSON.stringify(value) }], 'end_turn')
}

// Server-sent events in the Messages API's streaming format.
function stream(block, stopReason) {
  const events = [
    ['message_start', { message: { id: 'msg_e2e', type: 'message', role: 'assistant', model: 'e2e', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } }],
    ...blockEvents(block),
    ['message_delta', { delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 20 } }],
    ['message_stop', {}],
  ]

  const body = events.map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify({ type: event, ...data })}\n\n`).join('')
  return new HttpResponse(encoder.encode(body), { headers: { 'content-type': 'text/event-stream' } })
}

function blockEvents(block) {
  const start = block.type === 'text' ? { type: 'text', text: '' } : { type: 'tool_use', id: block.id, name: block.name, input: {} }
  const delta = block.type === 'text' ? { type: 'text_delta', text: block.text } : { type: 'input_json_delta', partial_json: JSON.stringify(block.input) }

  return [
    ['content_block_start', { index: 0, content_block: start }],
    ['content_block_delta', { index: 0, delta }],
    ['content_block_stop', { index: 0 }],
  ]
}

const systemText = (body) => [body.system ?? []].flat().map((block) => (typeof block === 'string' ? block : block.text)).join('\n')

const hasToolResult = (body) =>
  body.messages.some((entry) => Array.isArray(entry.content) && entry.content.some((part) => part.type === 'tool_result'))

// Every piece is a chapter, numbered in order.
function labelPieces(body) {
  const { pieces } = JSON.parse(body.messages[0].content[0].text)

  return {
    title: 'The Harbour Keeper',
    author: 'E. Tester',
    kind: 'fiction',
    genres: ['mysteries'],
    mood: 'quiet, salt-worn',
    pieces: pieces.map((piece, index) => ({ index: piece.index, label: 'chapter', marker: String(index + 1), name: `chapter ${index + 1}` })),
  }
}

function anthropic(body) {
  const system = systemText(body)

  if (system.includes('You label the pieces')) return structured(labelPieces(body), body)
  if (system.includes('You write the recap')) return structured(RECAP, body)

  // A chapter chat: read the chapter first, then answer.
  return hasToolResult(body)
    ? stream({ type: 'text', text: AGENT_REPLY }, 'end_turn')
    : stream({ type: 'tool_use', id: 'toolu_e2e', name: 'get_chapter', input: { position: 1 } }, 'tool_use')
}

// R2's S3 API for the calls the storage service makes, kept in memory.
const objects = new Map()
const pathOf = (request) => decodeURIComponent(new URL(request.url).pathname).slice(1)
const noSuchKey = () => HttpResponse.xml('<Error><Code>NoSuchKey</Code><Message>The specified key does not exist.</Message></Error>', { status: 404 })
const headersOf = (object) => ({ 'content-length': String(object.data.length), 'content-type': object.contentType })

const r2 = [
  http.put(`${R2_BUCKET_URL}/*`, async ({ request }) => {
    const copySource = request.headers.get('x-amz-copy-source')

    if (copySource) {
      const object = objects.get(decodeURIComponent(copySource).split('/').slice(1).join('/'))
      if (!object) return noSuchKey()
      objects.set(pathOf(request), object)
      return HttpResponse.xml('<CopyObjectResult><ETag>"etag"</ETag><LastModified>2026-01-01T00:00:00.000Z</LastModified></CopyObjectResult>')
    }

    objects.set(pathOf(request), {
      data: Buffer.from(await request.arrayBuffer()),
      contentType: request.headers.get('content-type') ?? 'application/octet-stream',
    })

    return new HttpResponse(null, { headers: { etag: '"etag"' } })
  }),
  http.head(`${R2_BUCKET_URL}/*`, ({ request }) => {
    const object = objects.get(pathOf(request))
    return object ? new HttpResponse(null, { headers: headersOf(object) }) : new HttpResponse(null, { status: 404 })
  }),
  http.get(`${R2_BUCKET_URL}/*`, ({ request }) => {
    const object = objects.get(pathOf(request))
    return object ? new HttpResponse(object.data, { headers: headersOf(object) }) : noSuchKey()
  }),
  http.delete(`${R2_BUCKET_URL}/*`, ({ request }) => {
    objects.delete(pathOf(request))
    return new HttpResponse(null, { status: 204 })
  }),
]

mkdirSync(OUTBOX_DIR, { recursive: true })

const server = setupServer(
  http.post('https://api.anthropic.com/v1/messages', async ({ request }) => anthropic(await request.json())),
  ...r2,
  // No cover found, so the app draws one.
  http.get('https://openlibrary.org/search.json', () => HttpResponse.json({ docs: [] })),
  http.post('https://api.resend.com/emails', async ({ request }) => {
    const email = await request.json()
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    writeFileSync(join(OUTBOX_DIR, `${id}.json`), JSON.stringify(email))
    return HttpResponse.json({ id })
  }),
)

server.listen({ onUnhandledRequest: 'bypass' })
