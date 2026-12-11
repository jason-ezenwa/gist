import { GENRES } from '@gist/contracts'
import { ChoiceChips } from '@/components/ui/choice-chips'
import type { GenrePickerProps } from '../profile.types'

// The genres a reader has been reading lately, any number of them. Used by onboarding and the You page.
export function GenrePicker({ value, onChange, labelledBy, describedBy, invalid }: GenrePickerProps) {
  return (
    <ChoiceChips
      variant="pill"
      options={GENRES}
      value={value}
      onChange={onChange}
      invalid={invalid}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
    />
  )
}
