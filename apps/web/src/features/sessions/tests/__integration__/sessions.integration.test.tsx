import { APP_CONFIG, type SessionDetail } from '@gist/contracts'
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { setViewport } from '@/test/integration/viewport'
import {
  CHAT_PATH,
  detail,
  droppedUiStream,
  emptySession,
  FIRST_MESSAGE,
  OPENER,
  openUiStream,
  READ_METADATA,
  readReplyMessage,
  readTurnChunks,
  REPLY_TEXT,
  serveChapter,
  serveChapterChat,
  SESSION_ID,
  uiStream,
  userMessage,
} from './session-fixtures'

const AGENT_NAME = APP_CONFIG.agent.name
const SENT_OPENER = { message: { id: expect.any(String), text: OPENER } }

// Opens the chapter's chat.
const openChat = () => renderRoute(CHAT_PATH)

// A chat that was joined, with the opener stored and not answered yet.
function unansweredSession() {
  return detail({ messages: [userMessage('msg-1', OPENER)] })
}

describe('Chapter chat (integration)', () => {
  it('sends only the new message and shows the reply', async () => {
    setViewport('desktop')
    signInAs()
    const recorded = serveChapterChat(detail(), readTurnChunks('msg-streamed', 'Celia hid the letter.'))
    openChat()

    const composer = await screen.findByRole('textbox', { name: 'Message' })
    await userEvent.type(composer, 'What about Celia?{Enter}')

    expect(await screen.findByText('Celia hid the letter.')).toBeInTheDocument()
    expect(recorded.turns).toEqual([{ message: { id: expect.any(String), text: 'What about Celia?' } }])
    expect(screen.getByText('What about Celia?')).toBeInTheDocument()
  })

  it('draws the reply Markdown instead of showing its symbols', async () => {
    signInAs()
    const reply = { id: 'reply-md', role: 'assistant' as const, parts: [{ type: 'text', text: '- **Monday:** draft the post' }] }
    serveChapterChat(detail({ messages: [userMessage('msg-1', 'Hi'), reply] }))
    openChat()

    const item = await screen.findByRole('listitem')
    expect(item).toHaveTextContent('Monday: draft the post')
    expect(within(item).getByText('Monday:').tagName).toBe('STRONG')
  })

  it('does not start a turn when the last message is already answered', async () => {
    signInAs()
    const recorded = serveChapterChat(detail())
    openChat()

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(recorded.turns).toEqual([])
  })

  it('draws tool steps from their metadata, failures with their failed text, and falls back to the gear without metadata', async () => {
    signInAs()

    const reply = {
      id: 'msg-reply',
      role: 'assistant' as const,
      parts: [
        { type: 'tool-get_chapter', toolCallId: 'a', state: 'output-available', input: {}, output: { note: 'The Letter' }, toolMetadata: READ_METADATA },
        { type: 'tool-mystery', toolCallId: 'b', state: 'output-available', input: {}, output: {} },
        { type: 'tool-get_chapter', toolCallId: 'd', state: 'output-available', input: {}, output: { ok: false, note: 'Not read yet' }, toolMetadata: READ_METADATA },
        { type: 'tool-odd_icon', toolCallId: 'c', state: 'output-available', input: {}, output: {}, toolMetadata: { icon: 'not-an-icon', active: 'Doing', done: 'Did' } },
        { type: 'text', text: 'Done.' },
      ],
    }

    serveChapterChat(detail({ messages: [userMessage('msg-1', 'Hi'), reply] }))
    openChat()

    await userEvent.click(await screen.findByRole('button', { name: '4 steps' }))

    expect(screen.getByText('Read chapter 1')).toBeInTheDocument()
    expect(screen.getByText('The Letter')).toBeInTheDocument()
    expect(screen.getByText("Couldn't read that chapter")).toBeInTheDocument()
    expect(screen.getByText('Not read yet')).toBeInTheDocument()
    expect(screen.getAllByText('Worked')).toHaveLength(2)
    expect(screen.queryByText('Did')).not.toBeInTheDocument()
  })

  it('shows a lone tool step as it is, in its done text, without a step count to open', async () => {
    signInAs()

    const reply = {
      id: 'msg-reply',
      role: 'assistant' as const,
      parts: [
        { type: 'tool-get_chapter', toolCallId: 'a', state: 'output-available', input: {}, output: { note: 'The Letter' }, toolMetadata: READ_METADATA },
        { type: 'text', text: 'Done.' },
      ],
    }

    serveChapterChat(detail({ messages: [userMessage('msg-1', 'Hi'), reply] }))
    openChat()

    expect(await screen.findByText('Read chapter 1')).toBeInTheDocument()
    expect(screen.getByText('The Letter')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1 step' })).not.toBeInTheDocument()
  })

  it('closes the composer at the message limit', async () => {
    signInAs()
    serveChapterChat(detail({ userMessageCount: 40 }))
    openChat()

    expect(await screen.findByText(/has used its 40 messages/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeDisabled()
  })

  it('shows the working state for a turn running elsewhere, then the reply once it lands', async () => {
    signInAs()
    serveChapter(detail({ status: 'working', messages: [userMessage('msg-1', 'Hi')] }))
    let polls = 0
    let turnsSent = 0

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => {
        polls += 1
        return HttpResponse.json(polls === 1 ? detail({ status: 'working', messages: [userMessage('msg-1', 'Hi')] }) : detail())
      }),
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), () => {
        turnsSent += 1
        return HttpResponse.json({ message: 'unexpected' }, { status: 500 })
      }),
    )

    openChat()

    expect(await screen.findByText('Thinking')).toBeInTheDocument()
    expect(await screen.findByText(REPLY_TEXT, {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByText('Thinking')).not.toBeInTheDocument()
    expect(turnsSent).toBe(0)
  })

  it('offers a retry when a turn running elsewhere fails, without starting one itself', async () => {
    signInAs()
    serveChapter(detail({ status: 'working', messages: [userMessage('msg-1', 'Hi')] }))
    let polls = 0
    let turnsSent = 0

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => {
        polls += 1
        return HttpResponse.json(detail({ status: polls === 1 ? 'working' : 'ready', messages: [userMessage('msg-1', 'Hi')] }))
      }),
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), () => {
        turnsSent += 1
        return HttpResponse.json({ message: 'unexpected' }, { status: 500 })
      }),
    )

    openChat()

    expect(await screen.findByRole('button', { name: 'Retry' }, { timeout: 5000 })).toBeInTheDocument()
    expect(turnsSent).toBe(0)
  })

  it('puts a message the server never stored back in the composer when the connection drops', async () => {
    signInAs()
    serveChapterChat(detail())
    const turns: unknown[] = []

    server.use(
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), async ({ request }) => {
        turns.push(await request.json())
        return HttpResponse.error()
      }),
    )

    openChat()

    await userEvent.type(await screen.findByRole('textbox', { name: 'Message' }), 'Make it shorter{Enter}')

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Make it shorter'))
    expect(turns).toEqual([{ message: { id: expect.any(String), text: 'Make it shorter' } }])
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  it('puts a message refused because a turn is running back in the composer and says why', async () => {
    signInAs()
    serveChapterChat(detail())

    server.use(
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), () =>
        HttpResponse.json({ statusCode: 409, code: 'turn-running', message: 'Refused' }, { status: 409 }),
      ),
    )

    openChat()

    const composer = await screen.findByRole('textbox', { name: 'Message' })
    await userEvent.type(composer, 'Make it shorter{Enter}')

    expect(await screen.findByText("Your message wasn't sent. Try sending it again.")).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Make it shorter')
    expect(screen.queryByText('Make it shorter', { selector: 'p' })).not.toBeInTheDocument()
  })

  it('shows Retry instead of rerunning an unanswered message when the page is reopened', async () => {
    signInAs()
    const recorded = serveChapterChat(unansweredSession())

    openChat()

    expect(await screen.findByText("This message hasn't been answered.")).toBeInTheDocument()
    expect(recorded.turns).toEqual([])

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(recorded.turns).toEqual([{}])
  })

  it('shows a reply that came back empty as a failed turn with Retry, not as a blank reply', async () => {
    signInAs()
    let session = emptySession()
    serveChapter(session)
    const turns: unknown[] = []

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), async ({ request }) => {
        turns.push(await request.json())

        if (turns.length === 1) {
          return uiStream([
            { type: 'start', messageId: 'msg-empty' },
            { type: 'start-step' },
            { type: 'finish-step' },
            { type: 'finish' },
            { type: 'error', errorText: 'Something went wrong writing this reply. Try again.' },
          ])
        }

        session = detail({ messages: [userMessage('msg-1', OPENER), readReplyMessage()] })
        return uiStream(readTurnChunks())
      }),
    )

    openChat()

    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    // In one check: the streamed reply is redrawn from the stored session once it lands.
    await waitFor(() => expect(screen.getByText(REPLY_TEXT)).toBeInTheDocument())
    expect(turns).toEqual([SENT_OPENER, {}])
  })

  it('puts a message the agent declined back in the composer and says so', async () => {
    signInAs()
    serveChapterChat(detail())

    server.use(
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), () =>
        uiStream([
          { type: 'start', messageId: 'msg-declined-reply' },
          { type: 'start-step' },
          { type: 'finish-step' },
          { type: 'finish' },
          { type: 'error', errorText: 'reply-declined' },
        ]),
      ),
    )

    openChat()

    await userEvent.type(await screen.findByRole('textbox', { name: 'Message' }), 'Something it declines{Enter}')

    expect(await screen.findByText(`${AGENT_NAME} couldn't answer that message, so it's back in the box. Try rewording it.`)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Something it declines')
    expect(screen.queryByText('Something it declines', { selector: 'p' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  it('says so when the opener is declined, without a Retry', async () => {
    signInAs()
    serveChapterChat(emptySession())

    server.use(
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), () =>
        uiStream([
          { type: 'start', messageId: 'msg-declined-reply' },
          { type: 'start-step' },
          { type: 'finish-step' },
          { type: 'finish' },
          { type: 'error', errorText: 'first-message-declined' },
        ]),
      ),
    )

    openChat()

    expect(await screen.findByText(`${AGENT_NAME} couldn't answer that. Try asking another way.`)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  it('offers a retry after a failed turn, which reruns it without resending the message', async () => {
    signInAs()
    let session = emptySession()
    serveChapter(session)
    const turns: unknown[] = []

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), async ({ request }) => {
        turns.push(await request.json())
        if (turns.length === 1) return HttpResponse.json({ message: 'Internal server error' }, { status: 500 })
        session = detail({ messages: [userMessage('msg-1', OPENER), readReplyMessage()] })
        return uiStream(readTurnChunks())
      }),
    )

    openChat()

    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))

    // In one check: the streamed reply is redrawn from the stored session once it lands.
    await waitFor(() => expect(screen.getByText(REPLY_TEXT)).toBeInTheDocument())
    expect(turns).toEqual([SENT_OPENER, {}])
  })
})

describe('Losing the connection mid-reply (integration)', () => {
  // An empty chat whose turn stores the opener, then drops its stream. `status`: the server's from then on.
  function serveDropped(status: SessionDetail['status']) {
    const state = { session: emptySession() }
    serveChapter(state.session)

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(state.session)),
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), async ({ request }) => {
        const { message } = (await request.json()) as { message: { id: string } }
        state.session = detail({ status, messages: [userMessage(message.id, OPENER)] })
        return droppedUiStream(readTurnChunks().slice(0, 4))
      }),
    )

    return state
  }

  it('waits for a reply the server is still writing, then shows it, with no error', async () => {
    signInAs()
    const state = serveDropped('working')

    openChat()

    await waitFor(() => expect(state.session.messages).toHaveLength(1))
    expect(await screen.findByText('Thinking')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()

    state.session = detail({ messages: [...state.session.messages, readReplyMessage()] })

    expect(await screen.findByText(REPLY_TEXT, {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByText('Something went wrong. Try again.')).not.toBeInTheDocument()
  })

  it('offers a retry when the server lost the reply too', async () => {
    signInAs()
    serveDropped('ready')

    openChat()

    expect(await screen.findByText("This message hasn't been answered.")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })
})

describe('Stopping a turn (integration)', () => {
  const TURNS_URL = apiUrl(`/api/sessions/${SESSION_ID}/turns`)
  // The reply has started reading a chapter when it is stopped.
  const runningChunks = () => readTurnChunks().slice(0, 3)

  it('stops a running turn, leaves the composer usable and retries the same message', async () => {
    signInAs()
    let session = emptySession()
    serveChapter(session)
    const turns: unknown[] = []
    const stops: unknown[] = []

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(TURNS_URL, async ({ request }) => {
        turns.push(await request.json())
        if (turns.length === 1) return openUiStream(runningChunks())
        session = detail({ messages: [userMessage('msg-1', OPENER), readReplyMessage()] })
        return uiStream(readTurnChunks())
      }),
      http.post(`${TURNS_URL}/stop`, async ({ request }) => {
        stops.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )

    openChat()

    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText('You stopped this reply.')).toBeInTheDocument()
    // Names the message the stopped turn answers.
    expect(stops).toEqual([{ messageId: expect.any(String) }])
    // A lone step shows as it is, marked where the reply was cut off.
    expect(screen.getByText("Didn't finish")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1 step' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Stop' })).not.toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Hello')
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled()

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    // In one check: the streamed reply is redrawn from the stored session once it lands.
    await waitFor(() => expect(screen.getByText(REPLY_TEXT)).toBeInTheDocument())
    expect(turns).toEqual([SENT_OPENER, {}])
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
  })

  it('drops the stopped reply when a new message is sent instead', async () => {
    signInAs()
    // The server stores each sent message, and a reply only when the turn isn't stopped.
    let session = emptySession()
    serveChapter(session)
    const turns: unknown[] = []

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(TURNS_URL, async ({ request }) => {
        const body = (await request.json()) as { message?: { id: string; text: string } }
        turns.push(body)
        const sent = body.message ? [userMessage(body.message.id, body.message.text)] : []
        session = { ...session, messages: [...session.messages, ...sent] }
        if (turns.length === 1) return openUiStream(runningChunks())
        session = detail({ messages: [...session.messages, readReplyMessage('msg-streamed')] })
        return uiStream(readTurnChunks())
      }),
      http.post(`${TURNS_URL}/stop`, () => new HttpResponse(null, { status: 204 })),
    )

    openChat()

    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))
    await screen.findByText('You stopped this reply.')
    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Keep it short{Enter}')

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(screen.queryByText("Didn't finish")).not.toBeInTheDocument()
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
    expect(turns).toEqual([SENT_OPENER, { message: { id: expect.any(String), text: 'Keep it short' } }])
  })

  it('keeps a reply that was saved before the stop reached the server', async () => {
    signInAs()
    let session = emptySession()
    serveChapter(session)

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(TURNS_URL, () => openUiStream(runningChunks())),
      http.post(`${TURNS_URL}/stop`, () => {
        session = detail({ messages: [userMessage('msg-1', OPENER), readReplyMessage()] })
        return new HttpResponse(null, { status: 204 })
      }),
    )

    openChat()

    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
  })

  it('offers a retry when the stop ended the turn but its answer was lost', async () => {
    signInAs()
    // The server stores the opener, then the stop ends the turn with no reply.
    let session = emptySession()
    serveChapter(session)

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(TURNS_URL, async ({ request }) => {
        const body = (await request.json()) as { message: { id: string; text: string } }
        session = { ...session, messages: [userMessage(body.message.id, body.message.text)] }
        return openUiStream(runningChunks())
      }),
      http.post(`${TURNS_URL}/stop`, () => HttpResponse.error()),
    )

    openChat()

    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText('You stopped this reply.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('waits for the reply when the server could not stop the turn', async () => {
    signInAs()
    let session = emptySession()
    serveChapter(session)
    let reads = 0

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => {
        reads += 1
        return HttpResponse.json(session)
      }),
      http.post(TURNS_URL, () => openUiStream(runningChunks())),
      http.post(`${TURNS_URL}/stop`, () => {
        // The turn runs on and lands a moment later.
        session = { ...session, status: 'working' }

        setTimeout(() => {
          session = detail({ messages: [userMessage('msg-1', OPENER), readReplyMessage()] })
        }, 500)

        return HttpResponse.json({ message: 'Internal server error' }, { status: 500 })
      }),
    )

    openChat()

    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText(REPLY_TEXT, {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
    expect(reads).toBeGreaterThan(1)
  })
})

describe('Joining a chapter chat (integration)', () => {
  it('joins from the recap, then sends the opener as the reader’s first message and shows the reply', async () => {
    signInAs()
    const recorded = serveChapterChat(null)
    const router = renderRoute(CHAT_PATH.replace(/chat$/, 'recap'))

    await userEvent.click(await screen.findByRole('button', { name: 'Join the chat' }))

    await waitFor(() => expect(router.state.location.pathname).toBe(CHAT_PATH))
    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(screen.getByText(OPENER)).toBeInTheDocument()
    expect(recorded.joins).toBe(1)
    expect(recorded.turns).toEqual([SENT_OPENER])
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveAttribute('placeholder', 'Ask about chapter 2')
  })

  it('sends the opener to a joined chat that has no messages, once, and not again on reload', async () => {
    signInAs()
    const recorded = serveChapterChat(emptySession())
    openChat()

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(recorded.turns).toEqual([SENT_OPENER])

    cleanup()
    const reads = recorded.sessionReads
    openChat()

    await waitFor(() => expect(recorded.sessionReads).toBeGreaterThan(reads))
    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(recorded.turns).toEqual([SENT_OPENER])
  })

  it('opens the same chat with its history when the reader comes back', async () => {
    signInAs()
    const recorded = serveChapterChat(detail())
    openChat()

    expect(await screen.findByText(FIRST_MESSAGE)).toBeInTheDocument()
    expect(screen.getByText(REPLY_TEXT)).toBeInTheDocument()
    await waitFor(() => expect(recorded.sessionReads).toBeGreaterThan(0))
    expect(recorded.joins).toBe(0)
    expect(recorded.turns).toEqual([])
  })

  it('shows Join the chat beside the recap on a laptop before joining, then the chat in its place', async () => {
    setViewport('desktop')
    signInAs()
    serveChapterChat(null)
    openChat()

    const recap = await screen.findByRole('complementary', { name: 'Chapter 2 recap' })
    expect(await within(recap).findByText('it was ONE dance')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Message' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Join the chat' }))

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Chapter 2 recap' })).toBeInTheDocument()
  })

  it('says when the monthly chat limit is reached', async () => {
    signInAs()
    serveChapterChat(null)

    server.use(
      http.post(apiUrl(`/api/books/book-1/chapters/chapter-2/session`), () =>
        HttpResponse.json(
          { code: 'monthly-session-limit', message: 'Limit', used: 20, limit: 20, resetsAt: '2027-01-01T00:00:00.000Z' },
          { status: 429 },
        ),
      ),
    )

    openChat()
    await userEvent.click(await screen.findByRole('button', { name: 'Join the chat' }))

    expect(await screen.findByText("You've used all 20 chats this month. More on January 1.")).toBeInTheDocument()
  })
})
