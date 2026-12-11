import type { UserRole } from '@gist/contracts'

export type CurrentUser = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  role: UserRole
  image?: string
  createdAt: string
  updatedAt: string
}
