import { ChatCircleIcon } from '@phosphor-icons/react/dist/csr/ChatCircle'
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { DownloadSimpleIcon } from '@phosphor-icons/react/dist/csr/DownloadSimple'
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus'
import { Button } from '@/components/ui/button'
import { Section, Specimen } from './section.tsx'

const variants = ['primary', 'secondary', 'ghost', 'ghost-ink', 'destructive', 'link', 'brand'] as const
const sizes = ['sm', 'default', 'touch', 'lg', 'xl', 'overlay'] as const
const iconSizes = ['icon-sm', 'icon', 'icon-lg', 'icon-touch', 'icon-float'] as const

export function ButtonSection() {
  return (
    <Section
      title="Button"
      description="Primary appears at most once per view and never has an icon. Secondary and ghost lead with an icon that names the action. Navigation always ends with a trailing arrow. Corners follow height: 14px at 48px, 10px at 44px, 7px at 40px and below."
    >
      <div className="flex flex-col gap-6">
        {variants.map((variant) => (
          <Specimen key={variant} label={`variant="${variant}"`}>
            <div className="flex flex-wrap items-center gap-3">
              {sizes.map((size) => (
                <Button key={size} variant={variant} size={size}>
                  Button {size}
                </Button>
              ))}
              <Button variant={variant} disabled>
                Disabled
              </Button>
            </div>
          </Specimen>
        ))}
        <Specimen label="Icon sizes">
          <div className="flex flex-wrap items-center gap-3">
            {iconSizes.map((size) => (
              <Button key={size} size={size} aria-label={`Add (${size})`}>
                <PlusIcon />
              </Button>
            ))}
          </div>
        </Specimen>
        <Specimen label="Icons: primary none, secondary and ghost leading, navigation trailing">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Start</Button>
            <Button>
              <PlusIcon data-icon="inline-start" />
              New session
            </Button>
            <Button variant="ghost">
              <DownloadSimpleIcon data-icon="inline-start" />
              PDF
            </Button>
            <Button variant="ghost">
              All sessions
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </Specimen>
        <Specimen label="Width: a button fits its label, and a pair sits side by side, wrapping only when it runs out of room">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="primary" size="xl">
              Get started
            </Button>
            <Button size="xl">Sign in</Button>
          </div>
        </Specimen>
        <Specimen label="On phones, the one button that submits a focused form (sign in, onboarding) goes full width">
          <div className="flex w-80 max-w-full flex-col">
            <Button variant="primary" size="xl" className="w-full">
              Sign in
            </Button>
          </div>
        </Specimen>
        <Specimen label='size="icon-xl": a square beside an xl button, such as Reading now’s chat button. 48px on phones, 44px from md up'>
          <div className="flex w-80 max-w-full gap-2">
            <Button variant="primary" size="xl" className="flex-1">
              I’ve finished chapter 7
            </Button>
            <Button size="icon-xl" aria-label="Chat about this book">
              <ChatCircleIcon />
            </Button>
          </div>
        </Specimen>
        <Specimen label='size="overlay": buttons in a sheet or dialog. 48px in a phone bottom sheet, 36px in a laptop dialog'>
          <div className="flex w-80 max-w-full flex-col-reverse gap-2 md:flex-row md:justify-end">
            <Button size="overlay">Cancel</Button>
            <Button variant="primary" size="overlay">
              Save
            </Button>
          </div>
        </Specimen>
        <Specimen label="Loading">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" loading>
              Saving
            </Button>
            <Button loading>
              <DownloadSimpleIcon data-icon="inline-start" />
              PDF
            </Button>
          </div>
        </Specimen>
      </div>
    </Section>
  )
}
