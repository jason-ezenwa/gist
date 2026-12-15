import { useState } from 'react'
import { PageHeader } from '@/components/app-frame/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useShelf } from '@/features/books/hooks/use-books'
import { ChatList } from '@/features/sessions/list/components/chat-list'
import { ALL } from '@/features/sessions/sessions.constants'

// The Chats tab: every chapter chat, newest first, filtered to one book from the chips.
export function SessionsPage() {
  const [filter, setFilter] = useState(ALL)
  const { data: books = [] } = useShelf()

  return (
    <>
      <PageHeader title="Chats" />
      <div className="flex flex-1 justify-center px-6 pt-2 pb-12 md:pt-8">
        <Tabs value={filter} onValueChange={setFilter} className="w-full max-w-170 gap-4">
          <TabsList variant="pill" aria-label="Filter chats by book">
            <TabsTrigger value={ALL}>All</TabsTrigger>
            {books.map((book) => (
              <TabsTrigger key={book.id} value={book.id}>
                {book.title}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value={filter}>
            <ChatList bookId={filter === ALL ? null : filter} />
          </TabsContent>
        </Tabs>
      </div>
    </>
  )
}
