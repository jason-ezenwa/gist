import { BYTES_PER_MB, FILE_EXTENSIONS, PROFILE_FILE_LIMITS } from '@agent-app/contracts'

export const PROFILE_FILE_MAX_MB = PROFILE_FILE_LIMITS.maxBytes / BYTES_PER_MB

const typeNames = PROFILE_FILE_LIMITS.mimeTypes.map((mimeType) => FILE_EXTENSIONS[mimeType].toUpperCase())

export const PROFILE_FILE_TYPES_LABEL =
  typeNames.length > 1 ? `${typeNames.slice(0, -1).join(', ')} or ${typeNames.at(-1)}` : typeNames.join('')

export const PROFILE_FILE_ACCEPT = PROFILE_FILE_LIMITS.mimeTypes.join(',')

// Some browsers leave the type blank or generic; the extension decides then.
export const UNKNOWN_FILE_TYPES = ['', 'application/octet-stream']

export const PROFILE_FORM_ERRORS = {
  required: 'Answer this question',
  choose: 'Choose an option',
  chooseSome: 'Choose at least one',
  tooMany: (max: number) => `Choose up to ${max}`,
  tooLong: (max: number) => `Use ${max} characters or fewer`,
  range: (min: number, max: number) => `Use a whole number from ${min} to ${max}`,
  addFile: 'Add a file',
  wrongType: `Use a ${PROFILE_FILE_TYPES_LABEL}`,
  tooLarge: `That file is over ${PROFILE_FILE_MAX_MB} MB`,
} as const

export const WHOLE_NUMBER = /^-?\d+$/

export const HTTP_BAD_REQUEST = 400

export const HTTP_CONFLICT = 409

export const HTTP_PAYLOAD_TOO_LARGE = 413
