import { PROFILE_FIELDS, type UploadedFileRef } from '@agent-app/contracts'
import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/api/api-fetch'
import { createProfile, uploadProfileFile } from '@/lib/profile/profile-api'
import { emptyProfileForm, parseProfileForm } from '@/lib/profile/profile-form'
import { HTTP_BAD_REQUEST, HTTP_CONFLICT, HTTP_PAYLOAD_TOO_LARGE, PROFILE_FORM_ERRORS } from '@/lib/profile/profile.constants'
import type { ProfileFormValues } from '@/lib/profile/profile.types'
import type { OnboardingFormProps } from '../onboarding.types'
import { ProfileFields } from './profile-fields'

export function OnboardingForm({ onSaved, onAlreadyOnboarded }: OnboardingFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<ProfileFormValues>({ defaultValues: emptyProfileForm(PROFILE_FIELDS) })

  // null when any upload was refused.
  async function uploadFiles(files: Record<string, File>): Promise<Record<string, UploadedFileRef> | null> {
    const entries = Object.entries(files)
    const results = await Promise.allSettled(entries.map(([, file]) => uploadProfileFile(file)))
    const uploads: Record<string, UploadedFileRef> = {}
    let refused = false

    results.forEach((result, index) => {
      const key = entries[index][0]

      if (result.status === 'fulfilled') {
        uploads[key] = result.value
        return
      }

      refused = true
      const status = result.reason instanceof ApiError ? result.reason.status : null

      if (status === HTTP_PAYLOAD_TOO_LARGE) form.setError(key, { message: PROFILE_FORM_ERRORS.tooLarge })
      else if (status === HTTP_BAD_REQUEST) form.setError(key, { message: PROFILE_FORM_ERRORS.wrongType })
      else setFormError('We could not upload your file. Try again.')
    })

    return refused ? null : uploads
  }

  async function onSubmit(values: ProfileFormValues) {
    setFormError(null)
    const parsed = parseProfileForm(PROFILE_FIELDS, values)

    if (!parsed.ok) {
      for (const [key, message] of Object.entries(parsed.errors)) form.setError(key, { message })
      return
    }

    const uploads = await uploadFiles(parsed.files)
    if (!uploads) return

    try {
      onSaved(await createProfile({ answers: { ...parsed.answers, ...uploads } }))
    } catch (error) {
      if (error instanceof ApiError && error.status === HTTP_CONFLICT) {
        onAlreadyOnboarded()
        return
      }

      setFormError('We could not save your profile. Try again.')
    }
  }

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex w-full flex-col sm:block sm:max-w-220 sm:overflow-hidden sm:rounded-lg sm:border sm:border-border sm:bg-panel sm:shadow-panel"
      >
        <div className="px-5 pt-3 sm:px-10 sm:pt-8 sm:pb-2">
          <h1 className="text-title">Set up your profile</h1>
        </div>
        <div className="px-5 sm:px-10 sm:py-2">
          {formError ? (
            <Alert variant="destructive" className="mt-4">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}
          <ProfileFields fields={PROFILE_FIELDS} />
        </div>
        <div className="mt-auto flex justify-end border-t border-border-soft px-4 pt-3 pb-5 sm:px-10 sm:py-4">
          <Button type="submit" variant="primary" size="lg" loading={form.formState.isSubmitting} className="w-full sm:w-auto">
            Save and continue
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}
