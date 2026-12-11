import { zodResolver } from '@hookform/resolvers/zod'
import { createProfileSchema, DEFAULT_RECAP_STYLE, type CreateProfileRequest } from '@gist/contracts'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { GenrePicker } from '@/features/profile/components/genre-picker'
import { RecapStylePicker } from '@/features/profile/components/recap-style-picker'
import { useFirstName } from '@/hooks/use-first-name'
import { ApiError } from '@/lib/api/api-fetch'
import { createProfile, profileQueryOptions } from '@/lib/profile/profile-api'
import { HTTP_CONFLICT } from '@/lib/profile/profile.constants'
import { queryClient } from '@/lib/query-client'
import { GENRES_ERROR_ID, GENRES_HEADING_ID, RECAP_STYLE_HEADING_ID } from '../onboarding.constants'
import type { OnboardingFormProps } from '../onboarding.types'

// The onboarding sentence: "Lately, I’ve been reading… and I like my recaps…".
export function OnboardingForm({ onSaved, onAlreadyOnboarded }: OnboardingFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const firstName = useFirstName()

  const { control, handleSubmit, formState } = useForm<CreateProfileRequest>({
    resolver: zodResolver(createProfileSchema),
    defaultValues: { genres: [], recapStyle: DEFAULT_RECAP_STYLE },
  })

  const nothingPicked = useWatch({ control, name: 'genres', compute: (genres) => genres.length === 0 })

  async function onSubmit(values: CreateProfileRequest) {
    setFormError(null)

    try {
      queryClient.setQueryData(profileQueryOptions.queryKey, await createProfile(values))
      onSaved()
    } catch (error) {
      if (error instanceof ApiError && error.status === HTTP_CONFLICT) {
        onAlreadyOnboarded()
        return
      }

      setFormError('We could not save your preferences. Try again.')
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-1 flex-col gap-10 pt-10 sm:max-w-xl sm:flex-none sm:pt-20">
      {formError ? (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-col gap-10 sm:gap-8">
        <div className="flex flex-col gap-2">
          <p className="text-reading text-muted-foreground">
            {firstName ? `Hi ${firstName}, finish this sentence for us.` : 'Finish this sentence for us.'}
          </p>
          <h1 id={GENRES_HEADING_ID} className="text-title">
            Lately, I’ve been reading…
          </h1>
        </div>
        <Controller
          control={control}
          name="genres"
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-2">
              <GenrePicker
                value={field.value}
                onChange={field.onChange}
                labelledBy={GENRES_HEADING_ID}
                describedBy={fieldState.error ? GENRES_ERROR_ID : undefined}
                invalid={Boolean(fieldState.error)}
              />
              <FieldError id={GENRES_ERROR_ID} errors={[fieldState.error]} />
            </div>
          )}
        />
      </div>
      <div className="flex flex-col gap-4">
        <h2 id={RECAP_STYLE_HEADING_ID} className="text-subtitle">
          …and I like my recaps
        </h2>
        <Controller
          control={control}
          name="recapStyle"
          render={({ field }) => (
            <RecapStylePicker value={field.value} onChange={field.onChange} labelledBy={RECAP_STYLE_HEADING_ID} />
          )}
        />
      </div>
      <Button
        type="submit"
        variant="primary"
        size="cta"
        disabled={nothingPicked}
        loading={formState.isSubmitting}
        className="mt-auto w-full sm:mt-4"
      >
        Continue
      </Button>
    </form>
  )
}
