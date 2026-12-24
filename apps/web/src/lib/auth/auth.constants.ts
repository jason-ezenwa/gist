// Mirrors the server's Better Auth password limits.
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

export const TOO_MANY_REQUESTS_STATUS = 429
export const RATE_LIMITED_MESSAGE = 'Too many attempts. Try again in a few minutes.'

// The beta waitlist form, for anyone without an invite.
export const WAITLIST_URL = 'https://forms.gle/VCGyc7nCuAsdPhyJA'

export const PATHS = {
  // Open to everyone, signed in or not.
  landing: '/',
  home: '/home',
  signIn: '/sign-in',
  signUp: '/sign-up',
  onboarding: '/onboarding',
  profile: '/profile',
  addBook: '/add-book',
  book: '/books/:bookId',
  chapterRecap: '/books/:bookId/chapters/:chapterId/recap',
  chapterChat: '/books/:bookId/chapters/:chapterId/chat',
  // The Chats tab.
  sessions: '/sessions',
  verifyEmail: '/verify-email',
  emailVerified: '/email-verified',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
} as const

export function bookPath(bookId: string): string {
  return `/books/${encodeURIComponent(bookId)}`
}

function chapterPath(bookId: string, chapterId: string): string {
  return `${bookPath(bookId)}/chapters/${encodeURIComponent(chapterId)}`
}

export function chapterRecapPath(bookId: string, chapterId: string): string {
  return `${chapterPath(bookId, chapterId)}/recap`
}

export function chapterChatPath(bookId: string, chapterId: string): string {
  return `${chapterPath(bookId, chapterId)}/chat`
}

export const SIGN_UP_ERRORS: Record<number, string> = {
  [TOO_MANY_REQUESTS_STATUS]: RATE_LIMITED_MESSAGE,
}

export const SIGN_IN_ERRORS: Record<number, string> = {
  401: 'Incorrect email or password.',
  [TOO_MANY_REQUESTS_STATUS]: RATE_LIMITED_MESSAGE,
}
