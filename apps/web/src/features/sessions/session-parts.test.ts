import type { UIMessage } from 'ai'
import { describe, expect, it } from 'vitest'
import { messageBlocks, replyIsThinking, toolStepFor } from './session-parts'

type ToolPart = Parameters<typeof toolStepFor>[0]

function toolPart(toolCallId: string, output: unknown, state = 'output-available') {
  return { type: 'tool-save', toolCallId, state, input: {}, output } as unknown as UIMessage['parts'][number]
}

function assistant(id: string, parts: UIMessage['parts']): UIMessage {
  return { id, role: 'assistant', parts }
}

describe('messageBlocks', () => {
  it('groups consecutive tool calls, skips reasoning and hides compaction', () => {
    const blocks = messageBlocks(
      assistant('m', [
        { type: 'step-start' },
        toolPart('1', {}),
        { type: 'reasoning', text: 'thinking' },
        toolPart('2', {}, 'input-streaming'),
        { type: 'text', text: 'Summary of earlier turns', providerMetadata: { anthropic: { type: 'compaction' } } },
        { type: 'text', text: 'Here it is.' },
        toolPart('3', {}),
      ]),
      true,
    )

    expect(blocks.map((block) => (block.kind === 'text' ? block.text : block.steps.map((step) => step.running)))).toEqual([
      [false, true],
      'Here it is.',
      [false],
    ])
  })
})

describe('toolStepFor', () => {
  const metadata = { icon: 'book', active: 'Reading chapter 3', done: 'Read chapter 3', failed: "Couldn't read chapter 3" }

  const step = (state: string, output: unknown = { note: 'Chapter 3' }) =>
    toolStepFor({ ...toolPart('1', output, state), toolMetadata: metadata } as ToolPart, false)

  it('shows a finished step with its done text and note', () => {
    expect(step('output-available')).toMatchObject({ label: 'Read chapter 3', note: 'Chapter 3', running: false, unfinished: false })
  })

  it('shows a refused step with its failed text and note, not as unfinished', () => {
    expect(step('output-available', { ok: false, note: 'Not read yet' })).toMatchObject({
      label: "Couldn't read chapter 3",
      note: 'Not read yet',
      unfinished: false,
    })
  })

  it('marks a step that errored, was denied or was cut off as unfinished', () => {
    for (const state of ['output-error', 'output-denied', 'input-available']) {
      expect(step(state)).toMatchObject({ label: 'Reading chapter 3', note: "Didn't finish", running: false, unfinished: true })
    }
  })
})

describe('replyIsThinking', () => {
  const saved = toolPart('1', { ok: true })

  it('is true for a live reply whose last step has finished and whose next words have not started', () => {
    expect(replyIsThinking(assistant('m', []), true)).toBe(true)
    expect(replyIsThinking(assistant('m', [saved, { type: 'reasoning', text: 'next' }]), true)).toBe(true)
    expect(replyIsThinking(assistant('m', [{ type: 'text', text: 'Done.', state: 'done' }]), true)).toBe(true)
  })

  it('is false while text streams, a step runs, or the reply has ended', () => {
    expect(replyIsThinking(assistant('m', [saved, { type: 'text', text: 'Here', state: 'streaming' }]), true)).toBe(false)
    expect(replyIsThinking(assistant('m', [toolPart('2', {}, 'input-available')]), true)).toBe(false)
    expect(replyIsThinking(assistant('m', [saved]), false)).toBe(false)
  })
})
