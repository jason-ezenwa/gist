import type { NavIcon } from '@gist/contracts'
import { BooksIcon } from '@phosphor-icons/react/dist/csr/Books'
import { ChatsIcon } from '@phosphor-icons/react/dist/csr/Chats'
import { PlusCircleIcon } from '@phosphor-icons/react/dist/csr/PlusCircle'
import { UserCircleIcon } from '@phosphor-icons/react/dist/csr/UserCircle'

// One Phosphor icon per icon a nav item may name in the app config. Typed as BooksIcon because every
// Phosphor icon shares its props, which lets the current tab pass weight="fill".
export const NAV_ICON_COMPONENTS: Record<NavIcon, typeof BooksIcon> = {
  books: BooksIcon,
  chats: ChatsIcon,
  'plus-circle': PlusCircleIcon,
  'user-circle': UserCircleIcon,
}
