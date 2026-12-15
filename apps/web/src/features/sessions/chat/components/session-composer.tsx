import { SESSION_LIMITS } from '@gist/contracts'
import {
  Composer,
  ComposerActions,
  ComposerDictate,
  ComposerForm,
  ComposerInput,
  ComposerNotice,
  ComposerSubmit,
} from '@/components/session/composer'
import type { SessionComposerState } from '../chat.types'

// Stop replaces Send while a reply is written. Closed at the message limit, saying so.
export function SessionComposer({
  state,
  messageLimit,
  placeholder,
  draft,
  onSend,
  onStop,
}: {
  state: SessionComposerState
  messageLimit: number
  placeholder: string
  draft?: string
  onSend: (text: string) => void
  onStop: () => void
}) {
  const status = state === 'limit' ? 'closed' : state

  return (
    <Composer status={status} draft={draft} onSend={onSend} onStop={onStop}>
      {state === 'limit' ? <ComposerNotice>This chat has used its {messageLimit} messages.</ComposerNotice> : null}
      <ComposerForm>
        <ComposerInput label="Message" maxLength={SESSION_LIMITS.turnMessageMaxLength} placeholder={placeholder} />
        <ComposerActions>
          <ComposerDictate />
          <ComposerSubmit />
        </ComposerActions>
      </ComposerForm>
    </Composer>
  )
}
