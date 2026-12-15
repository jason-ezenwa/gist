import { fileURLToPath } from 'node:url'

export const API_PORT = 3100
export const WEB_PORT = 4173
export const API_URL = `http://localhost:${API_PORT}`
export const WEB_URL = `http://localhost:${WEB_PORT}`

export const SERVER_DIR = fileURLToPath(new URL('../server/', import.meta.url))
export const WEB_DIR = fileURLToPath(new URL('../web/', import.meta.url))
export const WEB_OUT_DIR = fileURLToPath(new URL('./.web-dist/', import.meta.url))
export const FAKE_APIS = fileURLToPath(new URL('./fake-apis.mjs', import.meta.url))
export const OUTBOX_DIR = fileURLToPath(new URL('./.outbox/', import.meta.url))

// Sign-up only takes invited emails, so start-stack invites this reader first.
export const READER = { email: 'ada@example.com', name: 'Ada' }

export const FIXTURES_DIR = fileURLToPath(new URL('./fixtures/', import.meta.url))

// Must match the R2_* values start-stack gives the server.
export const R2_BUCKET_URL = 'https://e2e-bucket.e2e-account.r2.cloudflarestorage.com'

export const RECAP = {
  cast: ['Wren', 'Old Tom', 'The Harbourmaster'],
  messages: [
    { kind: 'text', from: 'Wren', text: 'the lamp went out AGAIN' },
    { kind: 'text', from: 'Old Tom', text: 'lamps do that' },
    { kind: 'text', from: 'Wren', text: 'not when someone cuts the wick' },
    { kind: 'deleted', from: 'Old Tom', count: 2 },
    { kind: 'text', from: 'The Harbourmaster', text: 'nobody is cutting anything. go to bed' },
    { kind: 'text', from: 'Wren', text: 'then why is the knife wet' },
    { kind: 'left', from: 'The Harbourmaster' },
  ],
  preview: [0, 2, 5],
}

export const AGENT_REPLY = 'Wren is right to be suspicious: the wick was cut.'
