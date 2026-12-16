import { Wordmark } from '@/components/brand/wordmark'
import { BooksSection } from '@/features/design-system/components/books-section'
import { ButtonSection } from '@/features/design-system/components/button-section'
import { ColorSection } from '@/features/design-system/components/color-section'
import { FeedbackSection } from '@/features/design-system/components/feedback-section'
import { FormSection } from '@/features/design-system/components/form-section'
import { NavigationSection } from '@/features/design-system/components/navigation-section'
import { SurfaceSection } from '@/features/design-system/components/surface-section'
import { TypeSection } from '@/features/design-system/components/type-section'

// The reference for every token and primitive. A new primitive or variant is
// added here in every state before a screen uses it.
export function Component() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-12 px-4 py-8 sm:px-6 lg:py-12">
      <header className="flex flex-col items-start gap-3">
        <Wordmark />
        <h1 className="text-title">Design system</h1>
        <p className="text-ui text-muted-foreground">
          Every token and primitive, in every state. Build screens from these as they are.
        </p>
      </header>
      <ColorSection />
      <TypeSection />
      <ButtonSection />
      <FormSection />
      <FeedbackSection />
      <SurfaceSection />
      <NavigationSection />
      <BooksSection />
    </main>
  )
}
