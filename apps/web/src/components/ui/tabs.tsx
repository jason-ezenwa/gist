import * as React from "react"
import { cn } from "@/lib/utils"
import { Tabs as TabsPrimitive } from "radix-ui"

function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("flex flex-col gap-2", className)} {...props} />
}

// A segmented control on a soft ground. `fill` stretches the tabs across the width, as on phones.
// variant="pill": a row of round filters that scrolls sideways, the picked one in ink, as on the Chats tab.
function TabsList({
  className,
  fill = false,
  variant = "segmented",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & { fill?: boolean; variant?: "segmented" | "pill" }) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-fill={fill || undefined}
      data-variant={variant}
      className={cn(
        "group/tabs-list inline-flex w-fit items-center gap-0.5 rounded-lg bg-muted p-0.75 data-fill:flex data-fill:w-full data-[variant=pill]:flex data-[variant=pill]:w-full data-[variant=pill]:gap-2 data-[variant=pill]:overflow-x-auto data-[variant=pill]:rounded-none data-[variant=pill]:bg-transparent data-[variant=pill]:p-0",
        className
      )}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "inline-flex h-7 items-center justify-center gap-1.5 rounded-md px-2.5 text-tab whitespace-nowrap text-muted-foreground transition-colors outline-none group-data-fill/tabs-list:flex-1 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45 data-[state=active]:bg-card data-[state=active]:font-medium data-[state=active]:text-foreground data-[state=active]:shadow-tab group-data-[variant=pill]/tabs-list:h-9 group-data-[variant=pill]/tabs-list:shrink-0 group-data-[variant=pill]/tabs-list:rounded-full group-data-[variant=pill]/tabs-list:bg-secondary group-data-[variant=pill]/tabs-list:px-3.5 group-data-[variant=pill]/tabs-list:text-ui-strong group-data-[variant=pill]/tabs-list:text-secondary-foreground group-data-[variant=pill]/tabs-list:data-[state=active]:bg-primary group-data-[variant=pill]/tabs-list:data-[state=active]:text-primary-foreground group-data-[variant=pill]/tabs-list:data-[state=active]:shadow-none group-data-[variant=pill]/tabs-list:data-[state=active]:hover:text-primary-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn("flex-1 outline-none", className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
