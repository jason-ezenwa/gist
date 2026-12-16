import { roles } from '../design-system.constants'
import { Section, Specimen } from './section.tsx'

export function TypeSection() {
  return (
    <Section
      title="Type"
      description="Geist for everything, Geist Mono for labels. Each role sets size, line height and weight together."
    >
      <div className="flex flex-col gap-4">
        {roles.map((item) => (
          <Specimen key={item.role} label={`${item.role} · ${item.spec}`}>
            <p className={item.role}>{item.sample}</p>
          </Specimen>
        ))}
      </div>
    </Section>
  )
}
