import { cn } from '@/lib/utils'
import { palettes, semanticTokens, signals } from '../design-system.constants'
import { Section, Specimen } from './section.tsx'

export function ColorSection() {
  return (
    <Section
      title="Colour"
      description="The palette sits under semantic tokens. Components and screens only use the semantic layer. Ink fills the main action, beige the secondary ones, warm paper the cards. Lime marks only highlighted lines and the chapter you are about to start."
    >
      <div className="flex flex-col gap-6">
        {palettes.map((palette) => (
          <Specimen key={palette.name} label={palette.name}>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
              {palette.steps.map((step) => (
                <div key={step.name} className="flex flex-col gap-1">
                  <div className={cn('h-field rounded-md border', step.swatch)} />
                  <p className="text-label text-muted-foreground">{step.name}</p>
                </div>
              ))}
            </div>
          </Specimen>
        ))}
        <Specimen label="Semantic tokens">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {semanticTokens.map((token) => (
              <div
                key={token.name}
                className={cn('flex h-16 items-end rounded-lg border p-2 text-label', token.swatch)}
              >
                {token.name}
              </div>
            ))}
          </div>
        </Specimen>
        <Specimen label="Signals only ever appear as small dots, checks and underlines">
          <div className="flex flex-wrap gap-4">
            {signals.map((signal) => (
              <span key={signal.name} className="flex items-center gap-2 text-small">
                <span className={cn('size-1.5 rounded-full', signal.dot)} />
                {signal.name}
              </span>
            ))}
          </div>
        </Specimen>
      </div>
    </Section>
  )
}
