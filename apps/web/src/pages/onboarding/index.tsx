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
    <main className="flex min-h-svh flex-col px-6 pb-8 sm:items-center sm:pt-6 sm:pb-16">
      {/* Pinned, full width and opaque on phones so iOS doesn't blur it in the installed app, as in PageHeader. */}
      <div className="sticky top-0 z-10 -mx-6 flex h-18 shrink-0 items-center bg-background px-6 pt-6 sm:static sm:mx-0 sm:h-12 sm:self-stretch sm:p-0">
        <Wordmark />
      </div>
      {saved ? <OnboardingWelcome /> : <OnboardingForm onSaved={onSaved} onAlreadyOnboarded={onAlreadyOnboarded} />}
    </main>
  )
}
