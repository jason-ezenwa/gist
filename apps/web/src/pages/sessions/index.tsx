import { useState } from 'react'
import { PageHeader } from '@/components/app-frame/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SessionList } from '@/features/sessions/list/components/session-list'
import type { ListTab } from '@/features/sessions/list/list.types'

// Every session, active and archived.
export function SessionsPage() {
  const [tab, setTab] = useState<ListTab>('active')

  return (
    <>
      <PageHeader title="Sessions" />
      <div className="flex flex-1 justify-center px-4 pt-5 pb-12 md:px-6 md:pt-12">
        <Tabs value={tab} onValueChange={(value) => setTab(value === 'archived' ? 'archived' : 'active')} className="w-full max-w-170 gap-4">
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
    </>
  )
}
