# Gist

Gist is a reading companion: your book club, in your pocket. Read along, get
recaps from the cast, then talk it through with Gist. No spoilers past where
you are.

![Gist's landing page](docs/screenshots/landing/landing-desktop.jpg)

## Repository layout

| Workspace | What it is |
| --- | --- |
| `apps/server` | NestJS API on MongoDB (Mongoose), with Better Auth for email and password sign-in |
| `apps/web` | React 19 + Vite single-page app, styled with Tailwind v4 and shadcn components |
| `apps/e2e` | Playwright browser tests against the whole stack |
| `packages/contracts` | Types, constants and schemas shared by the web app and the server (`@gist/contracts`), including the app config |
| `packages/lint-rules` | Custom lint rules both apps load through oxlint |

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

## Design system

The web app's tokens live in `apps/web/src/index.css` (the brand's colours and
typeface in `apps/web/src/brand.css`) and every primitive is
shown on the `/design-system` page of the dev server. See
[apps/web/AGENTS.md](apps/web/AGENTS.md) for how to build UI with them.

## Settings worth knowing

Choices that shape how Gist runs, and where to change them.

| Choice | Value | Where |
| --- | --- | --- |
| CI deploys | Web on Cloudflare Pages through `wrangler` (project `gist`) once checks pass; API on Render, which deploys after checks pass | `.github/workflows/web.yml`, [docs/web-deploy.md](docs/web-deploy.md) |
| Usage caps | Per reader per UTC month: 40 chapter finishes and 20 chats, counted up and never given back; 40 reader messages per chat | `CHAPTER_LIMITS` in `packages/contracts/src/recaps.ts`, `SESSION_LIMITS` in `packages/contracts/src/sessions.ts`, `apps/server/src/app/usage` |
| Beta spots | 12 invited readers (`pnpm invite add --force` goes past it) | `BETA_SPOTS` in `beta-invites.constants.ts` |
| Rate limits | Sign-up, verification resends and password resets: 3 per 15 minutes per IP; uploads: 10 per hour per user | `apps/server/src/lib/auth-rate-limit.constants.ts`, `apps/server/src/app/throttle/throttle.constants.ts` |
| Client IP | Read from the header named by `TRUSTED_CLIENT_IP_HEADER` (`cf-connecting-ip` on Render) | `apps/server/src/lib/client-ip` |
| Compaction | Claude summarises the history at 90,000 input tokens | `COMPACTION_TRIGGER_TOKENS` and `COMPACTION_INSTRUCTIONS` in `agent.constants.ts` |
| Models | Chats on `claude-haiku-5-5` at medium effort, up to 10 steps a turn; recaps on `claude-sonnet-5-5` | `AGENT_MODEL`, `AGENT_EFFORT`, `AGENT_MAX_STEPS` in `agent.constants.ts`; `RECAP_MODEL` in `recaps.constants.ts` |
| Model disclosure | The agent may say it is built on Anthropic's technology only when asked | `AGENT_PERSONA` in `app-config.ts` |
| Uploads | Books as EPUB or PDF up to 50 MB; covers as JPEG, PNG or WebP up to 5 MB; under `pending/` until committed, in Cloudflare R2 | `UPLOAD_PURPOSES` in `packages/contracts/src/uploads.ts`, [docs/r2-setup.md](docs/r2-setup.md) |
| Email | Resend, from `APP_CONFIG.email.from` (`EMAIL_FROM` overrides it); strict verification (no session until verified) | `apps/server/src/lib/email`, `apps/server/src/lib/auth.ts` |

## License

[AGPL-3.0](LICENSE).

Geist and Geist Mono come from Fontsource under the SIL Open Font License.
