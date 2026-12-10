import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { Mark } from '@/components/brand/mark'
import { useCurrentUser } from '@/hooks/use-current-user'
import { PATHS } from '@/lib/auth/auth.constants'
import { WELCOME_DURATION_MS, WHITESPACE } from '../onboarding.constants'

// Shown after onboarding saves, then hands over to Home.
export function OnboardingWelcome() {
  const navigate = useNavigate()
  const { data: user } = useCurrentUser()
  const firstName = user?.name.trim().split(WHITESPACE)[0]

  useEffect(() => {
    const timer = setTimeout(() => navigate(PATHS.home, { replace: true }), WELCOME_DURATION_MS)
    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-5 pb-7 text-center motion-safe:animate-rise-in sm:pb-14">
      <Mark className="size-8" />
      <h1 className="text-display">{firstName ? `You're in, ${firstName}.` : "You're in."}</h1>
    </div>
  )
}
