import type { SessionDetail } from '@gist/contracts'
import { useQuery } from '@tanstack/react-query'
import { SessionChat, SessionChatFooter } from '@/components/session/session-chat'
import { SessionComposer } from './session-composer'
import { SessionConversation } from './session-conversation'
import { useSessionChat } from '../hooks/use-session-chat'
import type { SessionChatState, SessionComposerState } from '../chat.types'
import { sessionQueryOptions } from '../../sessions-api'

function composerState(session: SessionDetail, chat: SessionChatState): SessionComposerState {
  if (session.userMessageCount >= session.messageLimit) return 'limit'
  if (chat.stopping) return 'stopping'
  if (chat.canStop) return 'stoppable'
  return chat.busy || chat.waiting ? 'busy' : 'open'
}

function Conversation({
  session,
  fresh,
  opener,
  placeholder,
}: {
  session: SessionDetail
  fresh: boolean
  opener: string
  placeholder: string
}) {
  const chat = useSessionChat(session, fresh, opener)
  const working = chat.busy || chat.waiting

  return (
    <SessionChat aria-label="Chat">
      <SessionConversation messages={chat.messages} working={working} error={chat.error} onRetry={chat.retry} />
      <SessionChatFooter>
        <SessionComposer
          key={chat.unsent?.key}
          state={composerState(session, chat)}
          messageLimit={session.messageLimit}
          placeholder={placeholder}
          draft={chat.unsent?.text}
          onSend={chat.send}
          onStop={chat.stop}
        />
      </SessionChatFooter>
    </SessionChat>
  )
}

// A chapter's chat, starting from the session found for the chapter and kept current while a turn
// started elsewhere runs. An empty chat opens with `opener`.
export function ChapterChat({ session, opener, placeholder }: { session: SessionDetail; opener: string; placeholder: string }) {
  const { data, isFetchedAfterMount } = useQuery({ ...sessionQueryOptions(session.id, true), initialData: session })

  return <Conversation session={data} fresh={isFetchedAfterMount} opener={opener} placeholder={placeholder} />
}
