import { Link } from 'react-router'
import { PageHeader } from '@/components/app-frame/page-header'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { SHELF_CRUMB } from '@/features/books/book/book.constants'
import { ApiError } from '@/lib/api/api-fetch'
import { PATHS } from '@/lib/auth/auth.constants'

// A chapter's recap or chat while its book loads, or when the book or chapter can't be found.
export function ChapterPageFallback({ title, error, missing }: { title: string; error: unknown; missing: boolean }) {
  const notFound = missing || (error instanceof ApiError && error.status === 404)

  return (
    <>
      <PageHeader title={title} crumbs={[SHELF_CRUMB]} back={SHELF_CRUMB} />
      {notFound || error ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-ui text-muted-foreground">{notFound ? "We couldn't find this chapter." : "We couldn't load this chapter."}</p>
          <Button asChild>
            <Link to={PATHS.home}>Back to your shelf</Link>
          </Button>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center">
          <Spinner />
        </div>
      )}
    </>
  )
}
