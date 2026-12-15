import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { PATHS } from '@/lib/auth/auth.constants'
import { useRemoveBook } from '../../hooks/use-books'

// Confirms before deleting the book, then returns to the shelf.
export function RemoveBookDialog({
  bookId,
  title,
  open,
  onOpenChange,
}: {
  bookId: string
  title: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const removeBook = useRemoveBook(bookId)

  function remove() {
    removeBook.mutate(undefined, {
      onSuccess: () => navigate(PATHS.home),
      onError: () => toast.error("We couldn't remove this book. Try again."),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove from shelf?</DialogTitle>
          <DialogDescription>
            {title} and everything about it (including chats) will be deleted. This can't be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button size="overlay">Cancel</Button>
          </DialogClose>
          <Button variant="destructive" size="overlay" loading={removeBook.isPending} onClick={remove}>
            Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
