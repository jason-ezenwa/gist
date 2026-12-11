import { RECAP_STYLES, recapStyleSchema } from '@gist/contracts'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import type { RecapStylePickerProps } from '../profile.types'

// How a reader likes their recaps, exactly one style. Used by onboarding and the You page.
export function RecapStylePicker({ value, onChange, labelledBy }: RecapStylePickerProps) {
  function onValueChange(next: string) {
    const parsed = recapStyleSchema.safeParse(next)
    if (parsed.success) onChange(parsed.data)
  }

  return (
    <SegmentedControl value={value} onValueChange={onValueChange} aria-labelledby={labelledBy}>
      {RECAP_STYLES.map((style) => (
        <SegmentedControlItem key={style.value} value={style.value}>
          {style.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}
