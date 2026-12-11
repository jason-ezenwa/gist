import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight'
import type { PreferenceRowProps } from '../profile.types'

// One 56px line of a group on the You page: icon, label, the current value at the end, and a caret.
export function PreferenceRow({ icon, label, value, ...props }: PreferenceRowProps) {
  return (
    <button
      type="button"
      className="flex h-14 w-full items-center gap-4 px-4 text-left transition-colors not-last:border-b not-last:border-border hover:bg-accent [&_svg]:shrink-0"
      {...props}
    >
      <span aria-hidden="true" className="flex text-foreground [&_svg]:size-5.5">
        {icon}
      </span>
      <span className="shrink-0 grow text-control-lg">{label}</span>
      {value ? <span className="min-w-0 truncate text-right text-reading text-muted-foreground">{value}</span> : null}
      <CaretRightIcon aria-hidden="true" className="size-4.5 text-muted-foreground" />
    </button>
  )
}
