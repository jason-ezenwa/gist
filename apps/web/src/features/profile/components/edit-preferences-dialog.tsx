import { zodResolver } from '@hookform/resolvers/zod'
import { createProfileSchema, type CreateProfileRequest, type UpdateProfileRequest } from '@gist/contracts'
import { useMutation } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { profileQueryOptions, updateProfile } from '@/lib/profile/profile-api'
import { queryClient } from '@/lib/query-client'
import { EDIT_GENRES_ERROR_ID, EDIT_GENRES_LABEL_ID, EDIT_RECAP_STYLE_LABEL_ID } from '../profile.constants'
import type { EditPreferencesDialogProps, EditPreferencesFormProps } from '../profile.types'
import { changedPreferences } from '../profile.utils'
import { GenrePicker } from './genre-picker'
import { RecapStylePicker } from './recap-style-picker'

// Mounted each time the dialog opens, so it always starts from the saved preferences.
function EditPreferencesForm({ profile, onDone }: EditPreferencesFormProps) {
  const { control, handleSubmit } = useForm<CreateProfileRequest>({
    resolver: zodResolver(createProfileSchema),
    defaultValues: { genres: profile.genres, recapStyle: profile.recapStyle },
  })

  const save = useMutation({
    mutationFn: (changes: UpdateProfileRequest) => updateProfile(changes),
    onSuccess: (updated) => {
      queryClient.setQueryData(profileQueryOptions.queryKey, updated)
      onDone()
    },
  })

  function onSubmit(values: CreateProfileRequest) {
    const changes = changedPreferences(profile, values)
    if (changes) save.mutate(changes)
    else onDone()
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid gap-6">
      {save.isError ? (
        <Alert variant="destructive">
          <AlertDescription>We could not save your preferences. Try again.</AlertDescription>
        </Alert>
      ) : null}
      <Controller
        control={control}
        name="genres"
        render={({ field, fieldState }) => (
          <div className="flex flex-col gap-2.5">
            <span id={EDIT_GENRES_LABEL_ID} className="text-ui-strong">
              Genres
            </span>
            <GenrePicker
              value={field.value}
              onChange={field.onChange}
              labelledBy={EDIT_GENRES_LABEL_ID}
              describedBy={fieldState.error ? EDIT_GENRES_ERROR_ID : undefined}
              invalid={Boolean(fieldState.error)}
            />
            <FieldError id={EDIT_GENRES_ERROR_ID} errors={[fieldState.error]} />
          </div>
        )}
      />
      <Controller
        control={control}
        name="recapStyle"
        render={({ field }) => (
          <div className="flex flex-col gap-2.5">
            <span id={EDIT_RECAP_STYLE_LABEL_ID} className="text-ui-strong">
              Recap style
            </span>
            <RecapStylePicker value={field.value} onChange={field.onChange} labelledBy={EDIT_RECAP_STYLE_LABEL_ID} />
          </div>
        )}
      />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="secondary" size="overlay">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" variant="primary" size="overlay" loading={save.isPending}>
          Save
        </Button>
      </DialogFooter>
    </form>
  )
}

// Edits genres and recap style with the same pickers as onboarding.
export function EditPreferencesDialog({ profile, open, onOpenChange }: EditPreferencesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:max-w-lg">
        <DialogHeader>
          <DialogTitle>Reading preferences</DialogTitle>
          <DialogDescription>Your next recap or chat uses these.</DialogDescription>
        </DialogHeader>
        <EditPreferencesForm profile={profile} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
