import { APP_CONFIG } from '@gist/contracts';

export const RESEND_EMAILS_URL = 'https://api.resend.com/emails';

// The sender unless EMAIL_FROM overrides it.
export const DEFAULT_EMAIL_FROM = APP_CONFIG.email.from;

export const RESEND_TIMEOUT_MS = 10_000;

// Gist's Lime palette, as the web app's tokens. Inline styles only: email
// clients strip stylesheets.
export const COLORS = {
  ground: '#F6F5F3',
  card: '#FBFAF8',
  border: '#E5E2DD',
  ink: '#1A1A1A',
  inkMuted: '#5F5B57',
  // Lighter than muted for the fallback link, still 4.5:1 on the card.
  inkFaint: '#75706A',
  lime: '#C6F432',
  onInk: '#FFFFFF',
} as const;

// The brand face where the reader has it installed, else system fallbacks.
export const FONT_STACK =
  "'Geist','Helvetica Neue',Helvetica,Arial,sans-serif";
