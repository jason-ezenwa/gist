import type { RecapMessage } from '@gist/contracts'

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
