import type { ReactNode } from 'react'

export type SectionProps = {
  title: string
  description?: string
  children: ReactNode
}

export type SpecimenProps = {
  label: string
  children: ReactNode
}
