import { ArrowUpIcon } from '@phosphor-icons/react/dist/csr/ArrowUp'
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown'
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight'
import { CopyIcon } from '@phosphor-icons/react/dist/csr/Copy'
import { DotsThreeIcon } from '@phosphor-icons/react/dist/csr/DotsThree'
import { EyeIcon } from '@phosphor-icons/react/dist/csr/Eye'
import { MicrophoneIcon } from '@phosphor-icons/react/dist/csr/Microphone'
import { NotePencilIcon } from '@phosphor-icons/react/dist/csr/NotePencil'
import { ProhibitIcon } from '@phosphor-icons/react/dist/csr/Prohibit'
import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut'
import { ThumbsUpIcon } from '@phosphor-icons/react/dist/csr/ThumbsUp'
import { NAV_ITEMS } from '@gist/contracts'
import { NAV_ICON_COMPONENTS } from '@/components/app-frame/app-frame.constants'
import { PATHS } from '@/lib/auth/auth.constants'
import { DEMO_BOOK, DEMO_CAST, DEMO_CHAT, DEMO_RECAP, DEMO_SHELF, type DemoCastMember } from '../../landing.constants'
import { CastAvatar } from './cast-avatar'
import { DuchessAffairCover } from './landing-covers'

const LAPTOP_NAV_ITEMS = NAV_ITEMS.filter((item) => item.path !== PATHS.profile)
const EVENT_ICONS = { eye: EyeIcon, prohibit: ProhibitIcon }

// The laptop book view, drawn at 1440 × 900: the sidebar, then the chat about chapter 6 beside its recap.
export function LaptopBookScreen() {
  return (
    <div className="flex size-full overflow-hidden bg-background text-foreground">
      <div className="flex w-60 shrink-0 flex-col gap-6 border-r border-border px-3 pt-5 pb-3">
        <p className="flex items-baseline px-2.5 text-wordmark lowercase">
          gist
          <span className="ml-0.5 size-1.5 rounded-full bg-brand ring-1 ring-foreground" />
        </p>
        <div className="flex flex-col gap-0.5">
          {LAPTOP_NAV_ITEMS.map((item, index) => {
            const Icon = NAV_ICON_COMPONENTS[item.icon]
            const current = index === 0
            return (
              <span
                key={item.path}
                className={
                  current
                    ? 'flex h-10 items-center gap-2.5 rounded-md bg-secondary px-2.5 text-ui-current'
                    : 'flex h-10 items-center gap-2.5 rounded-md px-2.5 text-ui-strong'
                }
              >
                <Icon weight={current ? 'fill' : 'regular'} className={current ? 'size-4.5' : 'size-4.5 text-muted-foreground'} />
                {item.label}
              </span>
            )
          })}
        </div>
        <div className="flex flex-col gap-1">
          <p className="px-2.5 text-small-strong text-muted-foreground">Your books</p>
          <span className="flex h-10 items-center gap-2.5 rounded-md px-2.5 text-ui-strong">
            <span className="w-4.5 shrink-0 overflow-hidden rounded-xs shadow-cover">
              <DuchessAffairCover />
            </span>
            <span className="truncate">{DEMO_BOOK.title}</span>
            <span className="ml-auto size-1.5 shrink-0 rounded-full bg-brand ring-1 ring-foreground" />
          </span>
          {DEMO_SHELF.map(({ title, cover }) => (
            <span key={title} className="flex h-10 items-center gap-2.5 rounded-md px-2.5 text-ui-strong">
              <img src={cover} alt="" className="block aspect-2/3 w-4.5 shrink-0 rounded-xs object-cover shadow-cover" />
              <span className="truncate">{title}</span>
            </span>
          ))}
        </div>
        <div className="mt-auto flex items-center gap-2.5 rounded-lg border border-border bg-card p-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-small-strong">E</span>
          <span className="grow text-ui-strong">Emelie</span>
          <SignOutIcon className="m-1.5 size-4.5 text-muted-foreground" />
        </div>
      </div>
      <div className="flex min-w-0 flex-auto flex-col">
        <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-border-soft px-4">
          <span className="flex items-center gap-2 text-small text-muted-foreground">
            Shelf <CaretRightIcon className="size-3 text-icon" />
          </span>
          <span className="flex items-center gap-2 px-1">
            <span className="text-ui-strong">{DEMO_BOOK.title}</span>
            <span className="text-ui text-muted-foreground">Chapter 6</span>
            <CaretDownIcon className="size-3" />
          </span>
          <span className="ml-auto flex items-center gap-2">
            <NotePencilIcon className="m-1.5 size-4.5" />
            <span className="flex h-8 items-center rounded-md bg-primary px-3 text-ui-strong text-primary-foreground">
              I’ve finished chapter {DEMO_BOOK.nextChapter}
            </span>
            <DotsThreeIcon weight="bold" className="m-1.5 size-4.5" />
          </span>
        </div>
        <div className="flex min-h-0 flex-auto">
          <div className="flex min-w-0 flex-auto flex-col">
            <div className="grow overflow-hidden px-6 py-8">
              <div className="mx-auto flex max-w-160 flex-col gap-6">
                <p className="max-w-100 self-end rounded-group bg-secondary px-4 py-3 text-control-lg">{DEMO_CHAT.question}</p>
                <div className="flex flex-col gap-4 text-control-lg">
                  <p>{DEMO_CHAT.answer}</p>
                  <p>
                    {DEMO_CHAT.followUp.before}
                    <mark className="bg-brand px-1 text-brand-foreground">{DEMO_CHAT.followUp.highlight}</mark>
                    {DEMO_CHAT.followUp.after}
                  </p>
                </div>
                <span className="-ml-2 flex gap-1 text-muted-foreground">
                  <CopyIcon className="m-2.5 size-4.5" />
                  <ThumbsUpIcon className="m-2.5 size-4.5" />
                </span>
              </div>
            </div>
            <div className="px-6 pt-2 pb-6">
              <div className="mx-auto flex max-w-160 flex-col gap-2 rounded-3xl border border-border bg-card py-3 pr-3 pl-4 shadow-panel">
                <span className="flex h-8 items-center text-control-lg text-muted-foreground">{DEMO_CHAT.placeholder}</span>
                <span className="flex justify-end gap-2">
                  <span className="flex size-10 items-center justify-center rounded-full bg-secondary">
                    <MicrophoneIcon className="size-4.5" />
                  </span>
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <ArrowUpIcon weight="bold" className="size-4.5" />
                  </span>
                </span>
              </div>
            </div>
          </div>
          <div className="flex w-95 shrink-0 flex-col border-l border-border">
            <div className="flex h-12 items-center justify-between border-b border-border-soft px-4">
              <p className="text-ui-strong">{DEMO_BOOK.lastRecap.heading}</p>
              <span className="flex">
                <CastAvatar member="margaret" size="xs" />
                <CastAvatar member="celia" size="xs" className="-ml-1.5 ring-2 ring-background" />
                <CastAvatar member="ashby" size="xs" className="-ml-1.5 ring-2 ring-background" />
                <CastAvatar member="dowager" size="xs" className="-ml-1.5 ring-2 ring-background" />
              </span>
            </div>
            <div className="flex grow flex-col gap-3.5 overflow-hidden px-5 py-6">
              {DEMO_RECAP.messages.map((message) => {
                if (message.kind === 'event') {
                  const Icon = EVENT_ICONS[message.icon]
                  return (
                    <p key={message.text} className="flex items-center gap-1.5 self-center text-caption text-muted-foreground">
                      <Icon className="size-3.5" />
                      {message.text}
                    </p>
                  )
                }
                return <RecapBubble key={message.text} from={message.from} text={message.text} />
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function RecapBubble({ from, text }: { from: DemoCastMember; text: string }) {
  return (
    <div className="flex items-end gap-2">
      <CastAvatar member={from} size="sm" />
      <div className="flex max-w-72.5 flex-col gap-1">
        <span className="pl-3 text-caption text-muted-foreground">{DEMO_CAST[from].name}</span>
        <span className="rounded-2xl rounded-bl-tag border border-border bg-card px-3 py-2 text-ui">{text}</span>
      </div>
    </div>
  )
}
