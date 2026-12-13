import { APP_CONFIG } from '@gist/contracts'
import { Section, Specimen } from './section.tsx'

const roles = [
  { role: 'text-hero', spec: '44 / 48 · -3.5% → 64 / 68 · -4% from md · 600 · landing page only', sample: 'Your book club, in your pocket.' },
  { role: 'text-lede', spec: '17 / 26 → 19 / 30 from md · landing page', sample: 'Finish a chapter, get a recap from the cast, then talk it through.' },
  { role: 'text-section', spec: '30 / 36 · -3% → 44 / 50 · -3.5% from md · 600 · landing page', sample: 'Recaps written by the cast.' },
  { role: 'text-sticker', spec: '15 / 22 → 17 from md · 500 · landing page chat stickers', sample: 'she did WHAT?' },
  { role: 'text-title', spec: '26 / 32 · 600 · -2% · single-action screens', sample: 'New session' },
  { role: 'text-subtitle', spec: '18 / 24 · 600 · -2% · a second heading on a single-action screen', sample: '…and I like my recaps' },
  { role: 'text-name', spec: '22 / 28 · 500 · -2% · the reader’s name on the You page, and its large avatar', sample: 'Ada Obi' },
  { role: 'text-control-lg', spec: '16 / 24 · 500 · genre pills and You page rows', sample: 'Recap style' },
  { role: 'text-question', spec: '16 / 23 · 500', sample: 'What should we work on first?' },
  { role: 'text-reading', spec: '15 / 24', sample: 'Here is what I found, and what I would do next.' },
  { role: 'text-reading-strong', spec: '15 / 24 · 500', sample: 'Here is what I found.' },
  { role: 'text-ui', spec: '14 / 20', sample: 'Planning notes' },
  { role: 'text-ui-strong', spec: '14 / 20 · 500', sample: 'Notes' },
  { role: 'text-small', spec: '13 / 18', sample: 'Sessions' },
  { role: 'text-small-strong', spec: '13 / 18 · 500', sample: 'Recent sessions' },
  { role: 'text-caption', spec: '12 / 16', sample: '3 of 10 sessions used this month' },
  { role: 'text-ui-current', spec: '14 / 20 · 600 · the current laptop nav row', sample: 'Shelf' },
  { role: 'text-nav-label', spec: '12 / 16 · 500 · phone tab bar', sample: 'Chats' },
  { role: 'text-nav-label-current', spec: '12 / 16 · 600 · the current tab', sample: 'Shelf' },
  { role: 'text-tab', spec: '12.5 / 18', sample: 'Notes' },
  { role: 'text-tile', spec: '14 / 20 · 600 · -2%', sample: '86' },
  { role: 'text-label', spec: '11.5 / 16 · mono', sample: '22 Nov · v3' },
  { role: 'text-pill', spec: '11 / 20 · mono', sample: 'Ready' },
  { role: 'text-wordmark', spec: '20 / 24 · 700 · -4% · lowercase, with the lime dot', sample: APP_CONFIG.name.toLowerCase() },
  { role: 'text-field', spec: '16 / 22 on phones, 15 / 24 from md', sample: 'Write a message' },
  { role: 'text-book-title', spec: '22 / 28 · 600 · -3% on phones, 26 / 32 from md · the book being read', sample: 'Small Fires' },
  { role: 'text-book-heading', spec: '16 / 22 · 600 · -1% · a book in the Add book preview', sample: 'Small Fires' },
  { role: 'text-book-name', spec: '15 / 20 · 600 · -1% · a book under its cover on the shelf', sample: 'Small Fires' },
  { role: 'text-cover-title', spec: '20 / 24 · 600 · -3% · the title on a generated book cover', sample: 'Small Fires' },
  { role: 'text-cover-initials', spec: '12 / 1 · 600 · -2% · initials on a small generated cover', sample: 'SF' },
  { role: 'text-chapter-marker', spec: '15 / 1 · 600 · the marker in a chapter circle', sample: 'Pro' },
  { role: 'text-doc-title', spec: '17 / 22 · 500 · -1% · cards, documents and output panels', sample: 'Session summary' },
  { role: 'text-doc-body', spec: '13 / 19', sample: 'The points that came up, in the order they came up.' },
  { role: 'text-doc-caps', spec: '11 / 14 · 600 · 6% · caps', sample: 'Next steps' },
]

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
