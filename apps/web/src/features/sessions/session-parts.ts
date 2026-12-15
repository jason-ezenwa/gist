import { isOneOf, TOOL_ICONS, type SessionMessage } from '@gist/contracts'
import { isTextUIPart, isToolUIPart, type UIMessage } from 'ai'
import { FALLBACK_TOOL_STEP, RUNNING_STATES, TOOL_ICON_COMPONENTS, UNFINISHED_STEP_NOTE } from './sessions.constants'
import type { MessageBlock, Part, ToolPart, ToolStep } from './sessions.types'

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Claude's compaction summary is kept for the model, never drawn.
function isCompaction(part: Part): boolean {
  return isTextUIPart(part) && part.providerMetadata?.anthropic?.type === 'compaction'
}

function displayFor(metadata: ToolPart['toolMetadata']) {
  const { icon, active, done, failed } = metadata ?? {}

  if (!isOneOf(TOOL_ICONS, icon) || typeof active !== 'string' || typeof done !== 'string' || typeof failed !== 'string') {
    return FALLBACK_TOOL_STEP
  }

  return { icon: TOOL_ICON_COMPONENTS[icon], active, done, failed }
}

// Drawn only from the tool's metadata, else the gear. An `ok: false` output shows the failed
// text; only a step that errored or was cut off shows as unfinished.
export function toolStepFor(part: ToolPart, live: boolean): ToolStep {
  const started = RUNNING_STATES.has(part.state)
  const running = started && live
  const unfinished = (started && !live) || part.state === 'output-error' || part.state === 'output-denied'
  const { icon, active, done, failed } = displayFor(part.toolMetadata)
  const output: unknown = part.state === 'output-available' ? part.output : undefined
  const refused = isRecord(output) && output.ok === false
  const note = isRecord(output) && typeof output.note === 'string' ? output.note : null

  return {
    id: part.toolCallId,
    icon,
    label: running || unfinished ? active : refused ? failed : done,
    note: unfinished ? UNFINISHED_STEP_NOTE : note,
    running,
    unfinished,
  }
}

// Text parts become messages and consecutive tool calls share one list of steps, in the order written.
// Reasoning and the rest are left out. `live`: the reply is streaming.
export function messageBlocks(message: UIMessage, live = false): MessageBlock[] {
  const blocks: MessageBlock[] = []

  message.parts.forEach((part, index) => {
    if (isTextUIPart(part)) {
      if (!isCompaction(part) && part.text.trim()) blocks.push({ kind: 'text', key: `${message.id}-${index}`, text: part.text })
      return
    }

    if (!isToolUIPart(part)) return

    const last = blocks.at(-1)
    const step = toolStepFor(part, live)

    if (last?.kind === 'steps') last.steps.push(step)
    else blocks.push({ kind: 'steps', key: `${message.id}-${index}`, steps: [step] })
  })

  return blocks
}

// A live reply with nothing moving on screen: no text arriving and no step running, as while
// the agent thinks before its first words or between steps.
export function replyIsThinking(message: UIMessage, live: boolean): boolean {
  if (!live) return false
  const last = message.parts.findLast((part) => isTextUIPart(part) || isToolUIPart(part))
  if (!last) return true
  if (isTextUIPart(last)) return last.state !== 'streaming' || isCompaction(last) || !last.text.trim()
  return !RUNNING_STATES.has(last.state)
}

export function messageText(message: UIMessage): string {
  return message.parts
    .filter(isTextUIPart)
    .map((part) => part.text)
    .join('')
}

// The stored messages are AI SDK UI messages; the contracts type them loosely.
export function asUIMessages(messages: SessionMessage[]): UIMessage[] {
  return messages as UIMessage[]
}
