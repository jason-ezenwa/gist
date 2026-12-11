import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

// Status pills: solid, with light mono text naming where something stands. The tag variant labels instead.
const badgeVariants = cva(
  "inline-flex h-5 w-fit shrink-0 items-center gap-1 rounded-sm px-2 text-pill whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        ready: "bg-status-ready text-status-ready-foreground",
        working: "bg-status-working text-status-working-foreground",
        neutral: "bg-muted text-muted-foreground",
        brand: "gap-2 rounded-full bg-brand-tint px-2.5 text-brand-ink before:size-1.5 before:rounded-full before:bg-brand",
        // A short sans label on a soft ground, such as the reader's recap style under their name.
        tag: "h-auto rounded-tag bg-muted py-0.5 text-small-strong text-foreground",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

function Badge({
  className,
  variant = "neutral",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
