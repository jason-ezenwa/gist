import type { ReactNode } from 'react'

export type Crumb = { label: string; to: string }

export type PageHeaderProps = {
  title: string
  // Beside the title on larger screens, under it on phones.
  sub?: string
  // A status pill after the title, from md up.
  badge?: ReactNode
  crumbs?: Crumb[]
  // A back button on phones, where the crumbs don't show.
  back?: Crumb
  actions?: ReactNode
}
