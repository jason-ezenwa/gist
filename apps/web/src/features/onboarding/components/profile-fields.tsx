import type { ProfileFieldDefinition } from '@agent-app/contracts'
import { Controller, useFormContext } from 'react-hook-form'
import { ChoiceChips } from '@/components/ui/choice-chips'
import { FieldError } from '@/components/ui/field'
import { FileDrop } from '@/components/ui/file-drop'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { PROFILE_FILE_ACCEPT, PROFILE_FILE_MAX_MB, PROFILE_FILE_TYPES_LABEL } from '@/lib/profile/profile.constants'
import type { ProfileFormValues } from '@/lib/profile/profile.types'
import type { FormRowProps } from '../onboarding.types'

function FormRow({ label, labelId, htmlFor, hint, error, children }: FormRowProps) {
  const LabelTag = htmlFor ? 'label' : 'span'

  return (
    <div className="grid grid-cols-1 gap-2.5 border-t border-border-soft py-5 first:border-t-0 sm:grid-cols-[13.75rem_minmax(0,1fr)] sm:gap-8 sm:py-5.5">
      <div className="flex flex-col gap-1 sm:pt-2.5">
        <LabelTag id={labelId} htmlFor={htmlFor} className="text-ui-strong">
          {label}
        </LabelTag>
        {hint ? <span className="text-label text-muted-foreground">{hint}</span> : null}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        {children}
        <FieldError id={`${labelId}-error`}>{error}</FieldError>
      </div>
    </div>
  )
}

function errorProps(labelId: string, error: string | undefined) {
  return { 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${labelId}-error` : undefined }
}

function ProfileField({ field }: { field: ProfileFieldDefinition }) {
  const { control } = useFormContext<ProfileFormValues>()
  const inputId = `profile-${field.key}`
  const labelId = `${inputId}-label`
  const hint = field.hint ?? (field.required ? undefined : 'Optional')

  return (
    <Controller
      control={control}
      name={field.key}
      render={({ field: control, fieldState }) => {
        const error = fieldState.error?.message
        const row = { label: field.label, labelId, hint, error }
        const text = typeof control.value === 'string' ? control.value : ''
        const list = Array.isArray(control.value) ? control.value : []

        switch (field.kind) {
          case 'text':
            return (
              <FormRow {...row} htmlFor={inputId}>
                <Input id={inputId} placeholder={field.placeholder} {...errorProps(labelId, error)} {...control} value={text} />
              </FormRow>
            )
          case 'textarea':
            return (
              <FormRow {...row} htmlFor={inputId}>
                <Textarea id={inputId} rows={4} placeholder={field.placeholder} {...errorProps(labelId, error)} {...control} value={text} />
              </FormRow>
            )
          case 'number':
            return (
              <FormRow {...row} htmlFor={inputId}>
                <Input id={inputId} inputMode="numeric" className="sm:max-w-40" {...errorProps(labelId, error)} {...control} value={text} />
              </FormRow>
            )
          case 'select':
            return (
              <FormRow {...row} htmlFor={inputId}>
                <Select name={control.name} value={text} onValueChange={control.onChange}>
                  <SelectTrigger id={inputId} ref={control.ref} className="w-full sm:max-w-80" onBlur={control.onBlur} {...errorProps(labelId, error)}>
                    <SelectValue placeholder="Choose one" />
                  </SelectTrigger>
                  <SelectContent>
                    {field.options.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormRow>
            )
          case 'file':
            return (
              <FormRow {...row} htmlFor={inputId}>
                <FileDrop
                  id={inputId}
                  name={control.name}
                  accept={PROFILE_FILE_ACCEPT}
                  file={control.value instanceof File ? control.value : null}
                  onFileChange={control.onChange}
                  hint={`${PROFILE_FILE_TYPES_LABEL}, up to ${PROFILE_FILE_MAX_MB} MB`}
                  invalid={Boolean(error)}
                  aria-describedby={errorProps(labelId, error)['aria-describedby']}
                />
              </FormRow>
            )
          case 'multi-select':
            return (
              <FormRow {...row}>
                <ChoiceChips
                  aria-labelledby={labelId}
                  aria-describedby={errorProps(labelId, error)['aria-describedby']}
                  options={field.options}
                  value={list}
                  onChange={control.onChange}
                  invalid={Boolean(error)}
                />
              </FormRow>
            )
        }
      }}
    />
  )
}

export function ProfileFields({ fields }: { fields: readonly ProfileFieldDefinition[] }) {
  return fields.map((field) => <ProfileField key={field.key} field={field} />)
}
