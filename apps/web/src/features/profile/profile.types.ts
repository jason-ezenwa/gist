import type { Genre, ProfileResponse, RecapStyle } from '@gist/contracts'
import type { ComponentProps, ReactNode } from 'react'

type PickerProps<Value> = {
  value: Value
  onChange: (value: Value) => void
  // The id of the visible text that names the picker.
  labelledBy: string
}

export type GenrePickerProps = PickerProps<Genre[]> & {
  // The id of the error under the picker, when there is one.
  describedBy?: string
  invalid?: boolean
}

// Always holds a valid style, so it has no error state.
export type RecapStylePickerProps = PickerProps<RecapStyle>

export type PreferenceRowProps = ComponentProps<'button'> & {
  icon: ReactNode
  label: string
  // What the row is set to, shown at its end.
  value?: string
}

export type EditPreferencesDialogProps = {
  profile: ProfileResponse
  open: boolean
  onOpenChange: (open: boolean) => void
}

export type EditPreferencesFormProps = {
  profile: ProfileResponse
  onDone: () => void
}
