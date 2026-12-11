import * as React from "react"
import { cn } from "@/lib/utils"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"

// Exactly one of a few options, as equal segments on a soft ground, such as a reader's recap style.
// A radio group underneath, so arrow keys move the choice. 44px tap targets.
function SegmentedControl({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="segmented-control"
      orientation="horizontal"
      className={cn("flex w-full gap-1 rounded-touch bg-muted p-1", className)}
      {...props}
    />
  )
}

function SegmentedControlItem({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="segmented-control-item"
      className={cn(
        "inline-flex h-11 flex-1 items-center justify-center rounded-lg px-3 text-reading-strong whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-45 data-[state=checked]:bg-card data-[state=checked]:text-foreground data-[state=checked]:shadow-tab",
        className
      )}
      {...props}
    />
  )
}

export { SegmentedControl, SegmentedControlItem }
