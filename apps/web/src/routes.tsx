import { createBrowserRouter, type RouteObject } from 'react-router'
import { AddBookPage } from './pages/add-book/index.tsx'
import { BookPage } from './pages/books/[bookId]/index.tsx'
import { ChapterChatPage } from './pages/books/[bookId]/chapters/[chapterId]/chat/index.tsx'
import { RecapPage } from './pages/books/[bookId]/chapters/[chapterId]/recap/index.tsx'
import { AppFrame } from './components/app-frame/app-frame.tsx'
import { RootErrorBoundary, RootHydrateFallback, RootLayout } from './layouts/root-layout.tsx'
import { PATHS } from './lib/auth/auth.constants.ts'
import {
  requireNoProfile,
  requireNoSession,
  requireProfile,
  requireSession,
  sequence,
} from './lib/auth/session-loaders.ts'
import { EmailVerifiedPage } from './pages/email-verified/index.tsx'
import { ForgotPasswordPage } from './pages/forgot-password/index.tsx'
import { LandingPage } from './pages/landing/index.tsx'
import { OnboardingPage } from './pages/onboarding/index.tsx'
import { ProfilePage } from './pages/profile/index.tsx'
import { ResetPasswordPage } from './pages/reset-password/index.tsx'
import { SessionsPage } from './pages/sessions/index.tsx'
import { ShelfPage } from './pages/shelf/index.tsx'
import { SignInPage } from './pages/sign-in/index.tsx'
import { SignUpPage } from './pages/sign-up/index.tsx'
import { VerifyEmailPage } from './pages/verify-email/index.tsx'

// The design system page is a development aid, so it is left out of production builds.
const developmentRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/design-system',
        lazy: () => import('./pages/design-system/index.tsx'),
        hydrateFallbackElement: <p className="m-auto text-ui text-muted-foreground">Loading…</p>,
      },
    ]
  : []

export const routes: RouteObject[] = [
  {
    Component: RootLayout,
    HydrateFallback: RootHydrateFallback,
    ErrorBoundary: RootErrorBoundary,
    children: [
      {
        Component: AppFrame,
        loader: sequence(requireSession, requireProfile),
        children: [
          { path: PATHS.home, Component: ShelfPage },
          { path: PATHS.profile, Component: ProfilePage },
          { path: PATHS.addBook, Component: AddBookPage },
          { path: PATHS.book, Component: BookPage },
          { path: PATHS.chapterRecap, Component: RecapPage },
          { path: PATHS.chapterChat, Component: ChapterChatPage },
          { path: PATHS.sessions, Component: SessionsPage },
        ],
      },
      // No loader: the landing page shows to everyone, even while the API wakes up.
      { path: PATHS.landing, Component: LandingPage },
      { path: PATHS.onboarding, loader: sequence(requireSession, requireNoProfile), Component: OnboardingPage },
      { path: PATHS.signIn, loader: requireNoSession, Component: SignInPage },
      { path: PATHS.signUp, loader: requireNoSession, Component: SignUpPage },
      { path: PATHS.verifyEmail, Component: VerifyEmailPage },
      // The link signs the user in, so they go straight on to the app.
      { path: PATHS.emailVerified, loader: requireNoSession, Component: EmailVerifiedPage },
      { path: PATHS.forgotPassword, loader: requireNoSession, Component: ForgotPasswordPage },
      { path: PATHS.resetPassword, Component: ResetPasswordPage },
      ...developmentRoutes,
    ],
  },
]

export const router = createBrowserRouter(routes)
