import type { RecapMessage } from '@gist/contracts'
import { FireIcon } from '@phosphor-icons/react/dist/csr/Fire'
import { ProhibitIcon } from '@phosphor-icons/react/dist/csr/Prohibit'
import { CastAvatar } from './cast-avatar'

function RecapEvent({ message }: { message: Exclude<RecapMessage, { kind: 'text' }> }) {
  const Icon = message.kind === 'deleted' ? FireIcon : ProhibitIcon

  const text =
    message.kind === 'deleted'
      ? `${message.from} deleted ${message.count} ${message.count === 1 ? 'message' : 'messages'}`
      : `${message.from} has left the chat`

  return (
    <li className="flex items-center gap-1.5 self-center text-caption text-muted-foreground">
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {text}
    </li>
  )
}

// The recap as the cast's group chat: their messages, and who deleted messages or left.
export function RecapMessages({ cast, messages }: { cast: string[]; messages: RecapMessage[] }) {
  return (
    <ol aria-label="Recap" className="flex flex-col gap-4">
      {messages.map((message, index) =>
        message.kind === 'text' ? (
          // The recap never changes once ready, so its order is its identity.
          <li key={index} className="flex items-end gap-2">
            <CastAvatar name={message.from} cast={cast} />
            <div className="flex max-w-68 min-w-0 flex-col gap-1">
              <span className="pl-3 text-caption text-muted-foreground">{message.from}</span>
              <p className="rounded-2xl rounded-bl-tag border border-border bg-card px-3.5 py-2.5 text-reading wrap-anywhere">{message.text}</p>
            </div>
          </li>
        ) : (
          <RecapEvent key={index} message={message} />
        ),
      )}
    </ol>
  )
}
