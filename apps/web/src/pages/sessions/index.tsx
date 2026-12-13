import { useState } from 'react'
import { PageHeader } from '@/components/app-frame/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { NewSessionForm } from '@/features/sessions/components/new-session-form'
import { useUsage } from '@/features/sessions/hooks/use-sessions'
import { SessionList } from '@/features/sessions/list/components/session-list'
import type { ListTab } from '@/features/sessions/list/list.types'

// Starts a new session, then lists every session, active and archived.
// The form sits here until chats start from a book on the shelf.
export function SessionsPage() {
  const [tab, setTab] = useState<ListTab>('active')
  const { data: usage } = useUsage()
  const usageLabel = usage ? `${usage.sessions.used} of ${usage.sessions.limit} this month` : undefined

  return (
    <>
      <PageHeader title="Sessions" />
      <div className="flex flex-1 justify-center px-4 pt-5 pb-12 md:px-6 md:pt-12">
        <div className="flex w-full max-w-170 flex-col gap-10 md:gap-14">
          <NewSessionForm usageLabel={usageLabel} />
          <Tabs value={tab} onValueChange={(value) => setTab(value === 'archived' ? 'archived' : 'active')} className="w-full gap-4">
            <TabsList aria-label="Sessions">
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="archived">Archived</TabsTrigger>
            </TabsList>
            <TabsContent value="active">
              <SessionList tab="active" />
            </TabsContent>
            <TabsContent value="archived">
              <SessionList tab="archived" />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  )
}
