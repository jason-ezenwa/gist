# Gist

Gist is a reading companion. Add the book you're reading, finish a chapter,
and get a recap written by its cast, then talk the chapter through with Gist.
No spoilers past where you are.

<p>
  <img src="docs/screenshots/landing/landing-laptop.png" alt="Gist's landing page on a laptop" width="560">
  <img src="docs/screenshots/landing/landing-phone.png" alt="Gist's landing page on a phone" width="150">
</p>

## What's built, and what's coming

Built:

- Accounts with email verification, and an onboarding that asks what you read
  and how you like your recaps (messy, thoughtful or brief), editable later on
  the You page.
- Adding a book: upload an EPUB or PDF, check the chapters Gist found, and it
  joins your shelf with its cover.
- The shelf and each book's page with its chapters.

Coming next:

- Recaps: when you finish a chapter, its characters recap it as their own
  group chat, in the chapter's voice and your recap style.
- Chapter chat: talk a chapter through with Gist, which only knows the book up
  to where you are.

## Engineering highlights

- **Reading the book, not guessing it.** EPUBs are split from their own
  structure and PDFs from their bookmarks. A PDF with no bookmarks gets one
  small Claude call that finds where each section starts from page lines. The
  AI never sees the whole book and never rewrites its text.
- **Covers** come from the book itself, or from Open Library when it has none.
- **Tested against real infrastructure**: server integration tests boot the
  full Nest app on an in-memory MongoDB with the real migrations, web tests
  mock only the network, and Playwright runs the whole stack with Anthropic
  and Resend faked at the network layer.
- **Built to run on free tiers**: usage caps, rate limits on sign-up and
  uploads, and uploads that stay pending in R2 until a book is saved.

## Repository layout

| Workspace | What it is |
| --- | --- |
| `apps/server` | NestJS API on MongoDB (Mongoose), with Better Auth for email and password sign-in |
| `apps/web` | React 19 + Vite single-page app, styled with Tailwind v4 and shadcn components |
| `apps/e2e` | Playwright browser tests against the whole stack |
| `packages/contracts` | Types, constants and schemas shared by the web app and the server (`@gist/contracts`), including the app config |
| `packages/lint-rules` | Custom lint rules both apps load through oxlint |

## Where things live

- **App config**: `packages/contracts/src/app-config.ts` holds the app's name,
  slug, tagline, agent name and persona, email sender and the four tabs.
- **Reading preferences**: `GENRES` and `RECAP_STYLES` in
  `packages/contracts/src/profile.ts`. Onboarding, the You page, the server's
  validation and the agent's context all read them; a new preference is a
  schema and contract change.
- **The agent**: its prompt is in
  `apps/server/src/app/sessions/agent/agent.constants.ts` and its tools in
  `agent-tools.factory.ts`. Each tool's `metadata` drives how its step shows in
  the chat; add its icon to `TOOL_ICONS` in the contracts and to
  `TOOL_ICON_COMPONENTS` on the web.
- **Documents**: what tools save beside the chat. Add a kind to
  `DOCUMENT_KINDS`, then its schema, response and panel view.
- **Look**: the brand's colours and typeface are in
  `apps/web/src/brand.css`; every other token in `apps/web/src/index.css`
  reads from them. The mark is `apps/web/src/components/brand/mark.tsx`, with
  the browser tab icon in `apps/web/public/favicon.svg`.

## Running locally

1. Start a MongoDB replica set (Better Auth writes inside transactions, which
   need one). `scripts/local-mongo.sh start` runs one for this checkout alone.
2. Copy `apps/server/.env.example` to `apps/server/.env` and
   `apps/web/.env.example` to `apps/web/.env`. Uploads need the R2
   variables; see [docs/r2-setup.md](docs/r2-setup.md).
3. `pnpm install`, then `pnpm --filter server migrate:up` and
   `pnpm --filter server seed`.
4. `pnpm dev` applies any pending migrations, then starts the API on
   `http://localhost:3000` and the web app on `http://localhost:5173`.

In a Claude cloud session, `pnpm dev:claude:cloud` does all of this for you.
See [AGENTS.md](AGENTS.md).

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Pending migrations, then server and web app in watch mode |
| `pnpm build` | Build every workspace |
| `pnpm lint` | oxlint in every workspace |
| `pnpm test` | Unit tests in every workspace |
| `pnpm test:integration` | Integration tests in every workspace |
| `pnpm test:e2e` | Browser tests: builds and starts the whole stack, then runs Playwright |

Each also runs per app, for example `pnpm --filter server test:integration`.

## Testing

Unit and integration tests run separately with Vitest, so `test` stays fast
and never needs a database.

Integration tests live in an `__integration__/` folder inside the module they
cover, next to that module's fixtures.

| App | File name | Runs against |
| --- | --- | --- |
| `apps/server` | `__integration__/*.integration.spec.ts` | The full Nest app on an in-memory MongoDB replica set, with the real migrations applied |
| `apps/web` | `__integration__/*.integration.test.tsx` | jsdom and the real route tree, with the API mocked by MSW |
| `apps/e2e` | `tests/*.spec.ts` | Chromium against the built web app and API on an in-memory MongoDB, with Anthropic and Resend faked at the network layer (`fake-apis.mjs`), so no keys are needed |

CI runs the browser test in `browser-test.yml`.

The shared harness:

- `apps/server/test/integration/`: `global-setup.mts` starts MongoDB once per
  run and applies the migrations, `setup.ts` empties the database after every
  test (so seed in `beforeEach`), and `createTestApp()` boots the app. Assert
  on stored data with `getTestDatabase()`.
- `apps/web/src/test/integration/`: the MSW server and its baseline handlers.
  Override one for a single test with `server.use(...)`. A request with no
  handler fails the test. `renderRoute(path)` renders the app at a path and
  `signInAs()` serves a session.

`apps/server/src/test-utils/mock-of-type.ts` builds typed partial mocks
(`mockOfType<T>(...)`) in place of `as any`.

## Database indexes

Indexes are created in migrations (`apps/server/migrations`, run with
`migrate-mongo`), never in schema decorators.

## Lint rules

Both apps lint with oxlint. The custom rules in `packages/lint-rules` load
through oxlint's JS plugin support and are addressed as `local/<rule-name>`.
See that package's README for which app runs which rule.

## Design system

The web app's tokens live in `apps/web/src/index.css` (the brand's colours and
typeface in `apps/web/src/brand.css`) and every primitive is
shown on the `/design-system` page of the dev server. See
[apps/web/AGENTS.md](apps/web/AGENTS.md) for how to build UI with them.

## Settings worth knowing

Choices that shape how Gist runs, and where to change them.

| Choice | Value | Where |
| --- | --- | --- |
| CI deploys | Web on Cloudflare Pages through `wrangler` once checks pass (skipped until `CLOUDFLARE_PAGES_PROJECT` is set); API on Render, which deploys after checks pass | `.github/workflows/web.yml`, [docs/web-deploy.md](docs/web-deploy.md) |
| Usage caps | 10 sessions per user per UTC month; 40 user messages per session | `SESSION_LIMITS` in `packages/contracts/src/sessions.ts` |
| Rate limits | Sign-up, verification resends and password resets: 3 per 15 minutes per IP; uploads: 10 per hour per user | `apps/server/src/lib/auth-rate-limit.constants.ts`, `apps/server/src/app/throttle/throttle.constants.ts` |
| Client IP | Read from the header named by `TRUSTED_CLIENT_IP_HEADER` (`cf-connecting-ip` on Render) | `apps/server/src/lib/client-ip` |
| Compaction | Claude summarises the history at 100,000 input tokens | `COMPACTION_TRIGGER_TOKENS` and `COMPACTION_INSTRUCTIONS` in `agent.constants.ts` |
| Models | `claude-sonnet-5-5` at medium effort, up to 10 steps a turn | `AGENT_MODEL`, `AGENT_EFFORT`, `AGENT_MAX_STEPS` in `agent.constants.ts` |
| Model disclosure | The agent may say it is built on Anthropic's technology only when asked | `AGENT_PERSONA` in `app-config.ts` |
| Uploads | Books as EPUB or PDF up to 50 MB; covers as JPEG, PNG or WebP up to 5 MB; under `pending/` until committed, in Cloudflare R2 | `UPLOAD_PURPOSES` in `packages/contracts/src/uploads.ts`, [docs/r2-setup.md](docs/r2-setup.md) |
| Email | Resend, from `APP_CONFIG.email.from` (`EMAIL_FROM` overrides it); strict verification (no session until verified) | `apps/server/src/lib/email`, `apps/server/src/lib/auth.ts` |

## License

[AGPL-3.0](LICENSE).

Geist and Geist Mono come from Fontsource under the SIL Open Font License.
