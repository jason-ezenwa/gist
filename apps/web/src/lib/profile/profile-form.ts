import {
  FILE_EXTENSIONS,
  PROFILE_FILE_LIMITS,
  type ProfileAnswerInputs,
  type ProfileFieldDefinition,
  type UploadMimeType,
} from '@agent-app/contracts'
import { PROFILE_FORM_ERRORS, UNKNOWN_FILE_TYPES, WHOLE_NUMBER } from './profile.constants'
import type { ParsedProfileForm, ProfileFormErrors, ProfileFormValue, ProfileFormValues } from './profile.types'

export function emptyProfileForm(fields: readonly ProfileFieldDefinition[]): ProfileFormValues {
  return Object.fromEntries(
    fields.map((field) => [field.key, field.kind === 'multi-select' ? [] : field.kind === 'file' ? null : '']),
  )
}

function isEmpty(value: ProfileFormValue): boolean {
  if (value === null) return true
  if (value instanceof File) return false
  return Array.isArray(value) ? value.length === 0 : value.trim() === ''
}

function fileMimeType(file: File): UploadMimeType | null {
  const allowed: readonly string[] = PROFILE_FILE_LIMITS.mimeTypes
  if (allowed.includes(file.type)) return file.type as UploadMimeType
  if (!UNKNOWN_FILE_TYPES.includes(file.type)) return null
  const extension = file.name.split('.').pop()?.toLowerCase()
  const byExtension = extension === 'jpeg' ? 'jpg' : extension
  return PROFILE_FILE_LIMITS.mimeTypes.find((mimeType) => FILE_EXTENSIONS[mimeType] === byExtension) ?? null
}

function fileError(value: ProfileFormValue): string | null {
  if (!(value instanceof File)) return PROFILE_FORM_ERRORS.addFile
  if (!fileMimeType(value)) return PROFILE_FORM_ERRORS.wrongType
  return value.size > PROFILE_FILE_LIMITS.maxBytes ? PROFILE_FORM_ERRORS.tooLarge : null
}

function fieldError(field: ProfileFieldDefinition, value: ProfileFormValue): string | null {
  if (isEmpty(value)) {
    if (!field.required) return null
    if (field.kind === 'select') return PROFILE_FORM_ERRORS.choose
    if (field.kind === 'multi-select') return PROFILE_FORM_ERRORS.chooseSome
    if (field.kind === 'file') return PROFILE_FORM_ERRORS.addFile
    return PROFILE_FORM_ERRORS.required
  }

  if (field.kind === 'file') return fileError(value)
  if (value === null || value instanceof File) return PROFILE_FORM_ERRORS.required

  switch (field.kind) {
    case 'text':
    case 'textarea':
      return String(value).trim().length > field.maxLength ? PROFILE_FORM_ERRORS.tooLong(field.maxLength) : null
    case 'number': {
      const text = String(value).trim()
      const number = Number(text)
      return WHOLE_NUMBER.test(text) && number >= field.min && number <= field.max ? null : PROFILE_FORM_ERRORS.range(field.min, field.max)
    }
    case 'select':
      return field.options.some((option) => option.value === value) ? null : PROFILE_FORM_ERRORS.choose
    case 'multi-select':
      return value.length > field.maxItems ? PROFILE_FORM_ERRORS.tooMany(field.maxItems) : null
  }
}

// Uploaded with its real type, which the server checks.
function withMimeType(file: File): File {
  const mimeType = fileMimeType(file) ?? file.type
  return file.type === mimeType ? file : new File([file], file.name, { type: mimeType })
}

// Empty optional answers are left out.
export function parseProfileForm(fields: readonly ProfileFieldDefinition[], values: ProfileFormValues): ParsedProfileForm {
  const errors: ProfileFormErrors = {}
  const answers: ProfileAnswerInputs = {}
  const files: Record<string, File> = {}

  for (const field of fields) {
    const value = values[field.key] ?? null
    const error = fieldError(field, value)

    if (error) {
      errors[field.key] = error
      continue
    }

    if (value === null || isEmpty(value)) continue
    if (value instanceof File) files[field.key] = withMimeType(value)
    else if (field.kind === 'number') answers[field.key] = Number(String(value).trim())
    else answers[field.key] = Array.isArray(value) ? value : value.trim()
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, answers, files }
}
