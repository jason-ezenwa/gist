import { ArrowLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowLeft'
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import type { PageHeaderProps } from './app-frame.types'

// The top of a page. On phones it is the top bar, pinned, opaque and full width so iOS doesn't blur it in the installed app.
// From md up the title sits at the start, after any breadcrumbs.
export function PageHeader({ title, sub, badge, crumbs = [], back, actions }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-1 bg-background px-1.5 md:static md:h-12 md:gap-2.5 md:border-b md:border-border-soft md:px-4">
      {back ? (
        <Button asChild variant="ghost" size="icon-touch" className="md:hidden">
          <Link to={back.to} aria-label={`Back to ${back.label}`}>
            <ArrowLeftIcon aria-hidden="true" />
          </Link>
        </Button>
      ) : (
        // Balances the actions on phones, keeping the title centred.
        <span aria-hidden="true" className="w-11 shrink-0 md:hidden" />
      )}
      <div className="flex min-w-0 flex-1 items-center justify-center gap-2 md:justify-start">
        {crumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="hidden items-center gap-2 md:flex">
            {crumbs.map((crumb) => (
              <span key={crumb.to} className="flex items-center gap-2">
                <Link to={crumb.to} className="text-small whitespace-nowrap text-muted-foreground hover:text-foreground">
                  {crumb.label}
                </Link>
                <CaretRightIcon aria-hidden="true" className="size-3 text-icon" />
              </span>
            ))}
          </nav>
        ) : null}
        <div className="flex min-w-0 flex-col items-center md:flex-row md:items-baseline md:gap-2">
          <h1 className="max-w-full truncate text-ui-strong">{title}</h1>
          {sub ? <p className="max-w-full truncate text-small text-muted-foreground">{sub}</p> : null}
        </div>
        {badge ? <span className="hidden shrink-0 md:flex">{badge}</span> : null}
      </div>
      <div className="flex min-w-11 items-center justify-end gap-1.5 md:min-w-0">{actions}</div>
    </header>
  )
}
