import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ChipInput } from '@/components/ui/chip-input'
import { ChoiceChips } from '@/components/ui/choice-chips'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Combobox } from '@/components/ui/combobox'
import { FileDrop } from '@/components/ui/file-drop'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { SPECIMEN_CHOICES, SPECIMEN_COUNTRIES, SPECIMEN_GENRES } from '../design-system.constants'
import { Section, Specimen } from './section.tsx'

export function FormSection() {
  return (
    <Section
      title="Form"
      description="Fields wrap a label, a control and a description or error. Forms validate with Zod through react-hook-form."
    >
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <Specimen label="Input states">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ds-default">Default</FieldLabel>
              <Input id="ds-default" placeholder="ada@example.com" />
              <FieldDescription>We never share your email.</FieldDescription>
            </Field>
            <Field data-invalid>
              <FieldLabel htmlFor="ds-invalid">Invalid</FieldLabel>
              <Input id="ds-invalid" aria-invalid defaultValue="ada@" />
              <FieldError>Enter a valid email address</FieldError>
            </Field>
            <Field data-disabled>
              <FieldLabel htmlFor="ds-disabled">Disabled</FieldLabel>
              <Input id="ds-disabled" disabled defaultValue="Read only" />
            </Field>
          </FieldGroup>
        </Specimen>
        <Specimen label="Other controls">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="ds-select">Select</FieldLabel>
              <Select>
                <SelectTrigger id="ds-select" className="w-full">
                  <SelectValue placeholder="Choose a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="owner">Owner</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="ds-textarea">Textarea</FieldLabel>
              <Textarea id="ds-textarea" placeholder="Tell us more" />
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="ds-checkbox" defaultChecked />
              <FieldLabel htmlFor="ds-checkbox">Remember me</FieldLabel>
            </Field>
          </FieldGroup>
        </Specimen>
        <ProfileControls />
      </div>
    </Section>
  )
}

function ProfileControls() {
  const [roles, setRoles] = useState(['Research', 'Planning'])
  const [setups, setSetups] = useState<string[]>(['email'])
  const [genres, setGenres] = useState<string[]>(['romance'])

  const [file, setFile] = useState<File | null>(null)

  const [country, setCountry] = useState('NG')
  const [currency, setCurrency] = useState('USD')

  return (
    <>
      <Specimen label="Chip input, choice chips, suffixed input and combobox">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="ds-chips">Topics</FieldLabel>
            <ChipInput id="ds-chips" placeholder="Add a topic" max={3} value={roles} onChange={setRoles} />
          </Field>
          <Field>
            <FieldLabel id="ds-choices-label">Ways to reach you</FieldLabel>
            <ChoiceChips aria-labelledby="ds-choices-label" options={SPECIMEN_CHOICES} value={setups} onChange={setSetups} />
          </Field>
          <Field>
            <FieldLabel id="ds-pills-label">Pill chips (genres at onboarding)</FieldLabel>
            <ChoiceChips variant="pill" aria-labelledby="ds-pills-label" options={SPECIMEN_GENRES} value={genres} onChange={setGenres} />
          </Field>
          <Field>
            <FieldLabel id="ds-segmented-label">Segmented control (recap style)</FieldLabel>
            <SegmentedControl aria-labelledby="ds-segmented-label" defaultValue="messy">
              <SegmentedControlItem value="messy">Messy</SegmentedControlItem>
              <SegmentedControlItem value="thoughtful">Thoughtful</SegmentedControlItem>
              <SegmentedControlItem value="brief">Brief</SegmentedControlItem>
            </SegmentedControl>
          </Field>
          <Field>
            <FieldLabel htmlFor="ds-large-field">Large field (a search on Home)</FieldLabel>
            <InputGroup size="lg">
              <InputGroupInput id="ds-large-field" type="url" placeholder="Search" />
              <Button variant="primary" size="lg">
                Start
              </Button>
            </InputGroup>
          </Field>
          <Field>
            <FieldLabel htmlFor="ds-budget">Monthly budget</FieldLabel>
            <div className="flex gap-2">
              <InputGroup>
                <InputGroupInput id="ds-budget" inputMode="numeric" defaultValue="2,000" />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>per month</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger aria-label="Currency" className="w-28 shrink-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="NGN">NGN</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Field>
          <Field>
            <FieldLabel id="ds-combobox-label" htmlFor="ds-combobox">
              Combobox
            </FieldLabel>
            <Combobox
              id="ds-combobox"
              aria-labelledby="ds-combobox-label"
              options={SPECIMEN_COUNTRIES}
              value={country}
              onChange={setCountry}
              placeholder="Choose a country"
              searchPlaceholder="Search countries"
              emptyMessage="No country matches"
            />
          </Field>
        </FieldGroup>
      </Specimen>
      <Specimen label="File drop: empty or selected, and invalid">
        <FieldGroup>
          <FileDrop accept=".pdf,.docx" file={file} onFileChange={setFile} hint="PDF or DOCX, up to 5 MB" />
          <Field data-invalid>
            <FileDrop file={null} onFileChange={() => {}} hint="PDF or DOCX, up to 5 MB" invalid />
            <FieldError>That file is over 5 MB</FieldError>
          </Field>
        </FieldGroup>
      </Specimen>
      <Specimen label='File drop size="lg": the whole screen is about one file, as on Add book'>
        <FileDrop size="lg" file={null} onFileChange={() => {}} title="Drop an EPUB or PDF" hint="Up to 50 MB" />
      </Specimen>
    </>
  )
}
