import type { ProfileAnswerValue, ProfileFieldDefinition } from '@agent-app/contracts'

function optionLabel(field: ProfileFieldDefinition, value: string): string {
  if (field.kind !== 'select' && field.kind !== 'multi-select') return value
  return field.options.find((option) => option.value === value)?.label ?? value
}

// An option shows its label and a file its name.
export function formatAnswer(field: ProfileFieldDefinition, value: ProfileAnswerValue | undefined): string {
  if (value === undefined) return '–'
  if (Array.isArray(value)) return value.map((item) => optionLabel(field, item)).join(', ')
  if (typeof value === 'object') return value.originalName
  return optionLabel(field, String(value))
}
