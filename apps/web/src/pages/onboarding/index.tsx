import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Wordmark } from '@/components/brand/wordmark'
import { PATHS } from '@/lib/auth/auth.constants'
import { OnboardingForm } from '@/features/onboarding/components/onboarding-form'
import { OnboardingWelcome } from '@/features/onboarding/components/onboarding-welcome'

// One screen after verifying: the reader's genres and recap style, then the welcome, then Add book.
export function OnboardingPage() {
  const navigate = useNavigate()
  const [saved, setSaved] = useState(false)

  function onSaved() {
    setSaved(true)
  }

  // Already onboarded, for example in another tab: carry on as if this save had worked.
  function onAlreadyOnboarded() {
    navigate(PATHS.addBook, { replace: true })
  }

  return (
    <main className="flex min-h-svh flex-col px-6 pt-6 pb-8 sm:items-center sm:pb-16">
      <div className="flex h-12 items-center sm:self-stretch">
        <Wordmark />
      </div>
      {saved ? <OnboardingWelcome /> : <OnboardingForm onSaved={onSaved} onAlreadyOnboarded={onAlreadyOnboarded} />}
    </main>
  )
}
