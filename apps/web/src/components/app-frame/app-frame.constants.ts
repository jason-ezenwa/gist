import { APP_CONFIG, type NavIcon } from '@agent-app/contracts'
import { ChatsCircleIcon } from '@phosphor-icons/react/dist/csr/ChatsCircle'
import { HouseIcon } from '@phosphor-icons/react/dist/csr/House'
import { UserCircleIcon } from '@phosphor-icons/react/dist/csr/UserCircle'
import type { IconComponent } from '@/components/session/session.types'

// Remembers in this browser whether the reader hid the sidebar.
export const SIDEBAR_STORAGE_KEY = `${APP_CONFIG.slug}-sidebar-hidden`

// One drawn icon per icon a nav item may name in the app config.
export const NAV_ICON_COMPONENTS: Record<NavIcon, IconComponent> = {
  house: HouseIcon,
  chats: ChatsCircleIcon,
  'user-circle': UserCircleIcon,
}
