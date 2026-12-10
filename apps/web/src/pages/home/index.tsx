import { PageHeader } from '@/components/app-frame/page-header'
import { NewSessionForm } from '@/features/sessions/components/new-session-form'
import { HomeRecentSessions } from '@/features/sessions/list/components/home-recent-sessions'
import { useUsage } from '@/features/sessions/hooks/use-sessions'

// Starts a new session, and lists the latest ones with this month's count.
export function HomePage() {
  const { data: usage } = useUsage()
  const usageLabel = usage ? `${usage.sessions.used} of ${usage.sessions.limit} this month` : undefined

  return (
    <>
      <PageHeader title="Home" />
      <div className="flex flex-1 justify-center px-5 pt-9 pb-12 md:px-6 md:pt-24">
        <div className="flex w-full max-w-170 flex-col gap-10 md:gap-14">
          <NewSessionForm usageLabel={usageLabel} />
          <HomeRecentSessions usageLabel={usageLabel} />
        </div>
      </div>
    </>
  )
}
