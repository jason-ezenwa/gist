import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Avatar as AvatarPrimitive } from "radix-ui"

// Initials in a soft circle: 24px small, 32px default, 40px large, 64px at the top of the You page.
function Avatar({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Root> & {
  size?: "default" | "sm" | "lg" | "xl"
}) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size}
      className={cn(
        "group/avatar relative flex size-8 shrink-0 rounded-full select-none data-[size=lg]:size-10 data-[size=sm]:size-6 data-[size=xl]:size-16",
        className
      )}
      {...props}
    />
  )
}

// tone colours a recap character by their place in the cast: secondary, primary, brand (only one), then card.
const avatarFallbackVariants = cva(
  "flex size-full items-center justify-center rounded-full text-foreground text-ui-strong group-data-[size=sm]/avatar:text-doc-caps group-data-[size=xl]/avatar:text-name",
  {
    variants: {
      tone: {
        default: "bg-muted",
        secondary: "bg-secondary text-secondary-foreground",
        primary: "bg-primary text-primary-foreground",
        brand: "bg-brand text-brand-foreground",
        card: "bg-card ring-1 ring-border ring-inset",
      },
    },
    defaultVariants: {
      tone: "default",
    },
  }
)

function AvatarFallback({
  className,
  tone,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Fallback> & VariantProps<typeof avatarFallbackVariants>) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      data-tone={tone ?? "default"}
      className={cn(avatarFallbackVariants({ tone }), className)}
      {...props}
    />
  )
}

// Avatars overlapping in a row, each ringed in the page colour, such as a recap's cast.
function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cn("flex -space-x-1.5 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background", className)}
      {...props}
    />
  )
}

export { Avatar, AvatarFallback, AvatarGroup }
