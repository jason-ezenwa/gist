import { APP_CONFIG, type RecapMessage } from '@gist/contracts'

export const SPECIMEN_CHOICES = [
  { value: 'email', label: 'Email' },
  { value: 'chat', label: 'Chat' },
  { value: 'call', label: 'Call' },
] as const

export const SPECIMEN_COUNTRIES = [
  { value: 'GH', label: 'Ghana' },
  { value: 'KE', label: 'Kenya' },
  { value: 'NG', label: 'Nigeria' },
  { value: 'ZA', label: 'South Africa' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'US', label: 'United States' },
] as const

export const SPECIMEN_GENRES = [
  { value: 'romance', label: 'Romance' },
  { value: 'mysteries', label: 'Mysteries' },
  { value: 'fantasy', label: 'Fantasy' },
]

// Titles that land on each of the five generated colours.
export const GENERATED_TITLES = ['Small Fires', 'Paper Moons', 'Loud Weather', 'Sunday Bread', 'Night Swim', 'The Quiet Hours']

export const SPECIMEN_CAST = ['Margaret', 'Celia', 'The Dowager', 'Lord Ashby']

export const SPECIMEN_RECAP: RecapMessage[] = [
  { kind: 'text', from: 'Margaret', text: 'it was ONE dance' },
  { kind: 'text', from: 'Celia', text: 'with the wrong brother. in front of everyone.' },
  { kind: 'deleted', from: 'Margaret', count: 2 },
  { kind: 'text', from: 'Lord Ashby', text: 'I was standing right there' },
  { kind: 'text', from: 'The Dowager', text: 'I have never been so delighted' },
  { kind: 'left', from: 'The Dowager' },
]

export const variants = ['primary', 'secondary', 'ghost', 'ghost-ink', 'destructive', 'link', 'brand'] as const
export const sizes = ['sm', 'default', 'touch', 'lg', 'xl', 'overlay'] as const
export const iconSizes = ['icon-sm', 'icon', 'icon-lg', 'icon-touch', 'icon-float'] as const

export const palettes = [
  {
    name: 'Surfaces, back to front',
    steps: [
      { name: 'plaster', swatch: 'bg-(--plaster)' },
      { name: 'panel', swatch: 'bg-(--panel)' },
      { name: 'paper', swatch: 'bg-(--paper)' },
      { name: 'page', swatch: 'bg-(--page)' },
    ],
  },
  {
    name: 'Lines and ink',
    steps: [
      { name: 'line-soft', swatch: 'bg-(--line-soft)' },
      { name: 'line', swatch: 'bg-(--line)' },
      { name: 'line-strong', swatch: 'bg-(--line-strong)' },
      { name: 'ink-faint', swatch: 'bg-(--ink-faint)' },
      { name: 'ink-muted', swatch: 'bg-(--ink-muted)' },
      { name: 'ink', swatch: 'bg-(--ink)' },
    ],
  },
  {
    name: 'Brand, from brand.css',
    steps: [
      { name: 'brand-primary', swatch: 'bg-(--brand-primary)' },
      { name: 'brand-primary-hover', swatch: 'bg-(--brand-primary-hover)' },
      { name: 'brand-secondary', swatch: 'bg-(--brand-secondary)' },
      { name: 'brand-secondary-tint', swatch: 'bg-(--brand-secondary-tint)' },
    ],
  },
  {
    name: 'Generated covers: a ground and its deeper mark',
    steps: [
      { name: 'peach', swatch: 'bg-(--peach)' },
      { name: 'peach-deep', swatch: 'bg-(--peach-deep)' },
      { name: 'sage', swatch: 'bg-(--sage)' },
      { name: 'sage-deep', swatch: 'bg-(--sage-deep)' },
      { name: 'sky', swatch: 'bg-(--sky)' },
      { name: 'sky-deep', swatch: 'bg-(--sky-deep)' },
      { name: 'butter', swatch: 'bg-(--butter)' },
      { name: 'butter-deep', swatch: 'bg-(--butter-deep)' },
      { name: 'lilac', swatch: 'bg-(--lilac)' },
      { name: 'lilac-deep', swatch: 'bg-(--lilac-deep)' },
    ],
  },
  {
    name: 'Status',
    steps: [{ name: 'ochre-dark', swatch: 'bg-(--ochre-dark)' }],
  },
  {
    name: 'Signals',
    steps: [
      { name: 'leaf', swatch: 'bg-(--leaf)' },
      { name: 'leaf-soft', swatch: 'bg-(--leaf-soft)' },
      { name: 'leaf-ink', swatch: 'bg-(--leaf-ink)' },
      { name: 'amber', swatch: 'bg-(--amber)' },
      { name: 'amber-soft', swatch: 'bg-(--amber-soft)' },
      { name: 'amber-ink', swatch: 'bg-(--amber-ink)' },
      { name: 'rose', swatch: 'bg-(--rose)' },
      { name: 'rose-soft', swatch: 'bg-(--rose-soft)' },
      { name: 'rose-ink', swatch: 'bg-(--rose-ink)' },
    ],
  },
]

export const semanticTokens = [
  { name: 'background', swatch: 'bg-background text-foreground' },
  { name: 'panel', swatch: 'bg-panel text-foreground' },
  { name: 'card', swatch: 'bg-card text-card-foreground' },
  { name: 'sheet', swatch: 'bg-sheet text-foreground' },
  { name: 'muted', swatch: 'bg-muted text-muted-foreground' },
  { name: 'accent', swatch: 'bg-accent text-accent-foreground' },
  { name: 'primary', swatch: 'bg-primary text-primary-foreground' },
  { name: 'primary-hover', swatch: 'bg-primary-hover text-primary-foreground' },
  { name: 'secondary', swatch: 'bg-secondary text-secondary-foreground' },
  { name: 'brand', swatch: 'bg-brand text-brand-foreground' },
  { name: 'brand-tint', swatch: 'bg-brand-tint text-brand-ink' },
  { name: 'status-ready', swatch: 'bg-status-ready text-status-ready-foreground' },
  { name: 'status-working', swatch: 'bg-status-working text-status-working-foreground' },
  { name: 'success-tint', swatch: 'bg-success-tint text-success-ink' },
  { name: 'warning-tint', swatch: 'bg-warning-tint text-warning-ink' },
  { name: 'destructive-tint', swatch: 'bg-destructive-tint text-destructive-ink' },
  { name: 'border', swatch: 'bg-border text-foreground' },
  { name: 'border-strong', swatch: 'bg-border-strong text-foreground' },
  { name: 'ring', swatch: 'bg-ring text-primary-foreground' },
]

export const signals = [
  { name: 'success', dot: 'bg-success' },
  { name: 'warning', dot: 'bg-warning' },
  { name: 'destructive', dot: 'bg-destructive' },
]

export const alertVariants = ['default', 'success', 'warning', 'destructive'] as const
export const badgeVariants = ['ready', 'working', 'neutral', 'brand', 'tag'] as const

export const roles = [
  { role: 'text-hero', spec: '44 / 56 · -3.5% → 76 / 96 · -4.5% from md · 600 · landing page only', sample: 'Your book club, in your pocket.' },
  { role: 'text-lede', spec: '17 / 26 → 20 / 30 from md · landing page', sample: 'Read along, get recaps from the cast, then talk it through.' },
  { role: 'text-title', spec: '26 / 32 · 600 · -2% · single-action screens', sample: 'Sign in' },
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
