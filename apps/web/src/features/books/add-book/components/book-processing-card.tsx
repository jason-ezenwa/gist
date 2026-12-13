import { Card } from '@/components/ui/card'
import { Meter } from '@/components/ui/meter'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'

// Where the drop area was while one request uploads the book and the server reads it.
export function BookProcessingCard({ fileName, progress }: { fileName: string; progress: number | null }) {
  const uploading = progress !== null
  const percent = Math.round((progress ?? 1) * 100)

  return (
    <Card variant="row" role="status" aria-label={uploading ? 'Uploading your book' : 'Reading your book'}>
      <Skeleton className="aspect-2/3 w-11 shrink-0 rounded-xs" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="truncate text-control-lg">{fileName}</p>
        {uploading ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-small text-muted-foreground">Uploading… {percent}%</span>
            <Meter track="line" min={0} max={100} value={percent} aria-label="Upload progress" />
          </div>
        ) : (
          <span className="flex items-center gap-2 text-small text-muted-foreground">
            <Spinner aria-hidden="true" role={undefined} />
            Reading your book…
          </span>
        )}
      </div>
    </Card>
  )
}
