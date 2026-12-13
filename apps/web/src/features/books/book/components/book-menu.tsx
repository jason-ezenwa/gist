import { DotsThreeIcon } from '@phosphor-icons/react/dist/csr/DotsThree'
import { TrashIcon } from '@phosphor-icons/react/dist/csr/Trash'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { RemoveBookDialog } from './remove-book-dialog'

export function BookMenu({ bookId, title }: { bookId: string; title: string }) {
  const [confirming, setConfirming] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-touch" aria-label="Book settings">
            <DotsThreeIcon aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setConfirming(true)}>
            <TrashIcon aria-hidden="true" />
            Remove from shelf
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <RemoveBookDialog bookId={bookId} title={title} open={confirming} onOpenChange={setConfirming} />
    </>
  )
}
