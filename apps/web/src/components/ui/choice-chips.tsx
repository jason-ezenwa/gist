import { CheckIcon } from "@phosphor-icons/react/dist/csr/Check"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const chipVariants = cva(
  "inline-flex items-center transition-colors group-data-invalid/choice-chips:border-destructive",
  {
    variants: {
      variant: {
        // Outlined chips with a check, for picking setup options in a form.
        default:
          "h-control-lg gap-1.5 rounded-md border border-input bg-card px-3.5 text-ui text-muted-foreground hover:border-border-strong hover:text-foreground aria-pressed:border-foreground aria-pressed:text-ui-strong aria-pressed:text-foreground",
        // Large round pills that fill with ink when picked, such as the genres a reader picks. 44px tap target.
        pill:
          "h-11 rounded-full border border-secondary bg-secondary px-4 text-control-lg text-secondary-foreground hover:border-border-strong aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

type ChoiceChipsProps<T extends string> = Omit<React.ComponentProps<"div">, "onChange"> &
  VariantProps<typeof chipVariants> & {
    options: ReadonlyArray<{ value: T; label: string }>
    value: T[]
    onChange: (value: T[]) => void
    invalid?: boolean
  }

// Toggle chips for picking one or more options.
function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  invalid,
  variant = "default",
  className,
  ...props
}: ChoiceChipsProps<T>) {
  function toggle(option: T) {
    onChange(value.includes(option) ? value.filter((item) => item !== option) : [...value, option])
  }

  return (
    <div
      role="group"
      data-slot="choice-chips"
      data-variant={variant}
      data-invalid={invalid || undefined}
      className={cn("group/choice-chips flex flex-wrap gap-2", className)}
      {...props}
    >
      {options.map((option) => {
        const selected = value.includes(option.value)

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(option.value)}
            className={chipVariants({ variant })}
          >
            {selected && variant === "default" ? <CheckIcon weight="bold" className="size-3.5" aria-hidden="true" /> : null}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export { ChoiceChips }
