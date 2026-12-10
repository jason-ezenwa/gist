import type { ProfileAnswerInputs } from '@gist/contracts'

export type ProfileFormValue = string | string[] | File | null

export type ProfileFormValues = Record<string, ProfileFormValue>

export type ProfileFormErrors = Record<string, string>

export type ParsedProfileForm =
  | { ok: true; answers: ProfileAnswerInputs; files: Record<string, File> }
  | { ok: false; errors: ProfileFormErrors }
