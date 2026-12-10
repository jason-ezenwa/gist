# agent-starter

A starting point for agent apps: sign-up with email verification, a profile
gate, chat sessions with a streaming Claude agent and its tools, documents
beside the chat, file uploads, a design system and CI. It runs end to end out of
the box with a placeholder agent and one placeholder tool (`save_note`).

A pnpm + Turborepo monorepo:

| Workspace | What it is |
| --- | --- |
| `apps/server` | NestJS API on MongoDB (Mongoose), with Better Auth for email and password sign-in |
| `apps/web` | React 19 + Vite single-page app, styled with Tailwind v4 and shadcn components |
| `apps/e2e` | Playwright browser tests against the whole stack |
| `packages/contracts` | Types, constants and schemas shared by the web app and the server (`@agent-app/contracts`), including the app config |
| `packages/lint-rules` | Custom lint rules both apps load through oxlint |

## Making it yours

Start with `pnpm init-app`, which renames the app everywhere (display name,
slug, database, bucket, package scope) and sets its brand colours, then run
`pnpm install`:

```bash
pnpm init-app --name "Acme Helper" --agent Ada --tagline "Help when you need it" \
  --email hello@acme.com --primary "#2f5d8a" --secondary "#7a4b8c"
```

Only `--name` is required; `pnpm init-app --help` lists the rest. It can run
again later. It also deletes the template-only rename check workflow. The rest is by hand:

- **App config**: `packages/contracts/src/app-config.ts` holds the app's name,
  slug, tagline, agent name and persona, email sender and sidebar nav.
- **Profile questions**: `PROFILE_FIELDS` in `packages/contracts/src/profile.ts`.
  The onboarding form, the server's validation and the agent's context are all
  built from it. A question is text, textarea, number, select, multi-select or
  file; a file is uploaded to R2 before submit and committed with the profile.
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
| `pnpm test:scripts` | Tests for the repository scripts |
| `pnpm init-app` | Rename and re-colour the app (see Making it yours) |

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

CI runs the browser test in `browser-test.yml`. The template's own
`template-rename.yml` renames the app with `pnpm init-app` and runs every check
again on the renamed copy; `pnpm init-app` deletes that workflow, so your app
keeps only its build, lint, test and deploy workflows.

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

## Tailored to the original app

This template was cut from a working product, and these choices came with it.
Change them to suit yours.

| Choice | Value | Where |
| --- | --- | --- |
| CI deploys | Web on Cloudflare Pages through `wrangler` once checks pass (skipped until `CLOUDFLARE_PAGES_PROJECT` is set); API on Render, which deploys after checks pass | `.github/workflows/web.yml`, [docs/web-deploy.md](docs/web-deploy.md) |
| Usage caps | 10 sessions per user per UTC month; 40 user messages per session | `SESSION_LIMITS` in `packages/contracts/src/sessions.ts` |
| Rate limits | Sign-up, verification resends and password resets: 3 per 15 minutes per IP; uploads: 10 per hour per user | `apps/server/src/lib/auth-rate-limit.constants.ts`, `apps/server/src/app/throttle/throttle.constants.ts` |
| Client IP | Read from the header named by `TRUSTED_CLIENT_IP_HEADER` (`cf-connecting-ip` on Render) | `apps/server/src/lib/client-ip` |
| Compaction | Claude summarises the history at 100,000 input tokens | `COMPACTION_TRIGGER_TOKENS` and `COMPACTION_INSTRUCTIONS` in `agent.constants.ts` |
| Models | `claude-sonnet-5-5` at medium effort, up to 10 steps a turn | `AGENT_MODEL`, `AGENT_EFFORT`, `AGENT_MAX_STEPS` in `agent.constants.ts` |
| Model disclosure | The agent may say it is built on Anthropic's technology only when asked | `AGENT_PERSONA` in `app-config.ts` |
| Uploads | PDF, PNG or JPEG up to 5 MB, under `pending/` until committed, in Cloudflare R2 | `UPLOAD_PURPOSES` in `packages/contracts/src/uploads.ts`, [docs/r2-setup.md](docs/r2-setup.md) |
| Email | Resend, from `APP_CONFIG.email.from` (Resend's test sender, which only reaches your own Resend account's address, until you verify a domain); strict verification (no session until verified) | `apps/server/src/lib/email`, `apps/server/src/lib/auth.ts` |

## License

[MIT](LICENSE).

The bundled fonts in `apps/web/src/assets/fonts` keep their own SIL Open Font
License (see the OFL files beside them).
