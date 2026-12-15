// While the recap is written: two typing bubbles, and what is happening for screen readers and anyone
// who looks closer.
export function RecapWriting() {
  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-small text-muted-foreground">
        Your recap is on its way
      </p>
      {[0, 1].map((bubble) => (
        <div key={bubble} aria-hidden="true" className="flex items-end gap-2">
          <span className="size-8 shrink-0 rounded-full bg-secondary" />
          <span className="flex h-10 items-center gap-1 rounded-2xl rounded-bl-tag border border-border bg-card px-3.5">
            <span className="size-1.5 animate-pulse rounded-full bg-foreground" />
            <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:150ms]" />
            <span className="size-1.5 animate-pulse rounded-full bg-icon [animation-delay:300ms]" />
          </span>
        </div>
      ))}
    </div>
  )
}
