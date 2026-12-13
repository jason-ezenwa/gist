import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus'
import { Link } from 'react-router'
import { PageHeader } from '@/components/app-frame/page-header'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'

export function ShelfHeader() {
  return (
    <PageHeader
      title="Shelf"
      actions={
        <Button asChild variant="ghost" size="icon-touch">
          <Link to={PATHS.addBook} aria-label="Add book">
            <PlusIcon aria-hidden="true" />
          </Link>
        </Button>
      }
    />
  )
}
