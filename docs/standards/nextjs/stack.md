# Next.js: Stack

Allowed versions are in [versions.json](versions.json).

## Core

- New project: `create` runs create-next-app (`--no-linter`: Oxlint is set up as in Code Quality), then:
  - Puts the stack's `create/` files over it. The security headers and Report-Only CSP of react-web.md are in `next.config.ts`.
  - Turns `experimental.agentUpgrade` off and drops its block from `AGENTS.md`: updates come through Renovate, while Next's reminders stop an agent's `next dev` or `next build`
  - Sets up shadcn/ui as in UI
- Node.js 26 LTS
- Next.js 16 (App Router, Turbopack) + React 19, with `reactCompiler: true` and the `babel-plugin-react-compiler` dev dependency, without which `next build` fails
- TypeScript 7 + `typedRoutes: true` (`next build` type-checks through the `tsc` CLI)
- pnpm 12. The build scripts that the stack's packages pull in are `false` in `allowBuilds` in `pnpm-workspace.yaml`: the packages work without them, but their install fails without these entries.
- Absolute imports via `paths` (`"@/*": ["./src/*"]`, without `baseUrl`)
- `nuqs` (URL state)
- Cache Components (`cacheComponents: true` + `"use cache"`) + `partialPrefetching: true` (requires `cacheComponents`)
- `ensureStatic`: required on static marketing and blog routes, as `rules.md` says; optional elsewhere, e.g. e-commerce pages with a static shell
- `instant`: for every page, `next dev` reports what keeps a navigation into it from showing its UI at once. `export const instant = false` opts out a segment that can't load instantly (optional).
- `navigation()` and `prefetch()` from `next/cache` (optional): fine-grained control over what a route excludes from prefetch and the shell
- `proxy.ts` instead of `middleware.ts`; it runs only on the Node.js runtime
- Browser-only values, and ones that depend on the user's time zone, locale or the current time:
  - Read them via `useSyncExternalStore` with a server snapshot, or render the component only in the browser with `use(browser())` (`browser` from `react-dom`) inside `Suspense`
  - A date in a fixed time zone may render on the server through `Intl.DateTimeFormat` with `timeZone`
  - A Server Component reads `new Date()`, `Math.random()` or `crypto.randomUUID()` after `await io()` (`next/cache`) inside `Suspense`, or inside `"use cache"` to capture the value into the shell. `connection()` stays only where code needs a real request, such as the CSP nonce.
- Metadata API, `sitemap.ts`, `robots.ts`, `next/og`

## UI

- Tailwind CSS 4 + shadcn/ui on Base UI, set up by `create` with `shadcn init -b base -p nova`
  - `shadcn` stays in `devDependencies`: the app only imports its CSS at build time, and in `dependencies` CI's `pnpm audit --prod` fails on its CLI's advisories
  - `create` darkens the light theme's `--muted-foreground`, `--destructive` and rings, since shadcn's defaults miss WCAG AA. The project's own colors keep that contrast: 4.5:1 for text, also `--muted-foreground` on `--muted` and `--destructive` on its button, 3:1 for the rings.
  - `create` sets `color-scheme` for both themes: without it, scrollbars and native controls stay light in the dark one
  - `create` ends the CSS with two rules outside the layers, since shadcn's classes hide keyboard focus on an invalid field, fade it on the destructive button and, in the dark theme, on the outline one, and don't dim a disabled button with `focusableWhenDisabled`
- `init` installs what components import without listing it (`@base-ui/react`, `class-variance-authority`, `lucide-react`): keep it, as react-web.md says. The rest (`cn` and others) comes with each component: don't install it separately.
- `lucide-react`
- `@svgr/webpack` via `turbopack.rules` (optional): custom SVGs as components
- `next/image` + `next/font`. `subsets` lists every script the UI shows: `create`'s layout loads Geist with `latin` only, so Cyrillic text needs `"cyrillic"`.
- Theme switching without a package: the `ThemeProvider` from shadcn's Vite dark mode guide, in the providers component. Not `next-themes`, which has had no release since before Cache Components.
  - `useTheme` goes in its own file, and the stored value is checked, not cast
  - The guide's `defaultTheme="dark"` is left out: without a stored theme, the script below follows the system
  - It reads the stored theme through `useSyncExternalStore` with `"system"` as the server snapshot: the guide's `useState` initializer reads `localStorage` during the prerender, and `next build` fails
  - `setTheme` notifies its subscribers, since the `storage` event fires only in other tabs
  - The provider applies the theme only in `useEffect`. Before the first paint, an inline script in the root layout's `<head>` does it: it adds the class `dark` to `<html>` when the provider's `storageKey` in `localStorage` holds `dark`, or doesn't hold `light` and `matchMedia("(prefers-color-scheme: dark)")` matches, otherwise `light`. `<html>` gets `suppressHydrationWarning`. The script in Next's "Preventing flash before hydration" guide sets `data-theme` instead, which shadcn's classes don't read, and its cookie option doesn't fit, since the root layout doesn't read `cookies()`.
- shadcn `toast` (Base UI's Toast)
- Motion: gestures and complex animations; page transitions via React `ViewTransition`

## Data Fetching / State

- RSC + Server Actions (the default for most CRUD)
- TanStack Query + `@tanstack/react-query-devtools` (optional): for data that lives on the client, such as polling, infinite scroll or realtime
  - It and `dehydrate()` read the current time, which fails the prerender outside `Suspense`. A prerendered route builds its hydration state as in "Build a prerenderable hydration state" of Next's TanStack Query guide.
- Zustand (optional): when distant parts of the app share client state

## Error Handling

- `error.tsx` / `global-error.tsx` / `not-found.tsx`
- `catchError` from `next/error`: error boundaries with retry for part of a screen, so no `react-error-boundary`

## Forms / Validation

- React Hook Form 7 + `@hookform/resolvers`
- `react-number-format` (optional): masks for money and numbers
- `libphonenumber-js` (optional): phone number validation and formatting
- Zod v4; `zod/mini` for the schemas the browser loads, such as those of forms and the client variables of `src/env.ts`: 5 KB of compressed JS instead of 23, and no `new Function` check, which sends a CSP report on every page that loads a schema
  - `zod/mini` has no error texts, so every error is "Invalid input": each check gets its own message, or `z.config(z.locales.en())` loads the English ones (1 KB)
  - A browser schema that needs the full `zod` calls `z.config({ jitless: true })` first, in its own module. Not in `src/instrumentation-client.ts`, which would load Zod on every page.

## API

- `next-safe-action` v8 (+ `@next-safe-action/adapter-react-hook-form`)
- Orval (optional): when the project's backend is a separate API with an OpenAPI document
  - Server code calls its `fetch` client (`client: "fetch"`) from `server-only` modules; reads from Client Components go through a Route Handler
  - `baseUrl: { runtime: "env.API_URL", imports: [{ name: "env", importPath: "@/env" }] }` takes the API's address from the env module
  - Only on the document of the project's own backend, not a third party's: a document can inject code into the generated client, as in Orval's advisories
  - Output in `src/shared/api/generated/` with `indexFiles: false`, so it has no barrel files
  - `override.fetch` with `forceSuccessResponse: true` and `includeHttpResponseReturnType: false`: by default a call reports a 404 or a 500 as a success, and its data is `{ data, status, headers }` instead of the response body

## Environment / Configuration

- `@t3-oss/env-nextjs`
  - The values the schema requires in `build` and `typecheck` are placeholders in the CI workflow's `env:`, not secrets, since its Pull Request jobs run the PR's code. Tests get theirs from Vitest's `test.env`.
- `server-only` + `client-only`, installed explicitly: Vitest and Knip don't see the copies inside `next`

## Database

- Hosting: Neon
  - A database branch per preview deployment, created from the staging database (never production) and deleted with the preview; migrations run on it before the preview starts
    - Neon's Vercel integration creates it from the project's default branch, at first also Production's: before production holds data, make a staging branch the default. Production keeps its own.
  - Supabase instead when the project uses it as a platform (auth, storage, realtime). Its hosted Postgres has no built-in `uuidv7()`: change the ID rule in the project's `server.md`.
- ORM: Drizzle ORM 0.45 + `drizzle-kit`
  - Installed without the `@rc` tag from Drizzle's docs, which is the 1.0 release candidate
  - On 0.x, ORM, Kit and Seed have different version numbers: pin each exactly and update them together
- `pg` (node-postgres): driver and pool, through `drizzle-orm/node-postgres`. Not `neon-http`, which has no interactive transactions.
  - On Vercel, pass the pool to `attachDatabasePool` from `@vercel/functions`, which needs the `@vercel/*` entry of `production.md` (Dependencies)
  - Neon's `DATABASE_URL` goes through PgBouncer, which refuses a connection whose pool config sets `statement_timeout`, `lock_timeout` or `options`: a migration sets server.md's `statement_timeout` on the role (`ALTER ROLE CURRENT_USER SET statement_timeout = '30s'`)
- Migrations: a `db:generate` script (`drizzle-kit generate`) writes them, and `src/migrate.mts` applies them, run by a `db:migrate` script (`node --env-file-if-exists=.env src/migrate.mts`), never on app start. The shared Oxlint config allows `process.env` in it.
  - Drizzle's `migrate()` (`drizzle-orm/node-postgres/migrator`) on its own `pg` client, on Neon's `DATABASE_URL_UNPOOLED` when it's set. It first runs `SET lock_timeout` and `SET statement_timeout = 0`, since a role's `statement_timeout` would stop a long migration.
  - Not `drizzle-kit migrate`, which doesn't show why a migration failed ([#6121](https://github.com/drizzle-team/drizzle-orm/issues/6121))
  - On Vercel, the build command runs it before `next build` (`pnpm db:migrate && pnpm build`): a failed migration fails the deployment, and a preview migrates its own Neon branch
  - With Docker + Coolify, the Dockerfile's build stage runs it the same way, before `pnpm build`. Coolify gives the build the app's variables (with its Build secrets setting on Docker BuildKit secrets they stay out of the image) and the database container's host name. Not Coolify's deployment commands: the pre-deployment one runs in the old container, the post-deployment one once the new version serves. A preview deployment gets a database of its own in the preview variables, which can start as copies of production's.
- `pgvector` (optional): embeddings and vector search

## Authentication

- Better Auth 1
  - `nextCookies()` from `better-auth/next-js` is the last plugin: otherwise auth calls in Server Actions don't set cookies
  - OAuth provider via `@better-auth/oauth-provider`, MCP via `@better-auth/mcp`
  - With email and password: `requireEmailVerification: true` (or `autoSignIn: false`), without which sign-up reports an existing email, and `revokeSessionsOnPasswordReset: true`, which is off by default
  - `advanced.backgroundTasks.handler: after` (from `next/server`) sends its emails after the response: awaited, they make a password reset slower for a registered email than for an unknown one
  - The rate limiter with `storage: "database"` or `"secondary-storage"`, never the in-memory default
  - Behind a proxy, `advanced.ipAddress` with `ipAddressHeaders` (the one header the proxy sets, such as Railway's `x-real-ip` or `cf-connecting-ip`) or `trustedProxies`. It ignores the framework's `trust proxy`, and without `trustedProxies` it skips a header with several addresses, such as an `X-Forwarded-For` chain: its rate limiter would then put every client in one bucket.
- or Clerk, when the project needs a managed service with prebuilt UI instead of auth in its own DB
- or Supabase Auth, only if Supabase is used as the platform

## Security / Rate Limiting

- Upstash Redis + Upstash Ratelimit (Arcjet when bot detection and attack protection are needed too)
- `sanitize-html`: on the server, only where user-provided HTML is rendered; it runs in Node without a DOM
- CSP details behind react-web.md's baseline:
  - `img-src` allows `data:` and `blob:` for inlined images and file previews
  - `style-src 'unsafe-inline'`: Next renders inline `style` attributes, and Base UI's ScrollArea and Select insert `<style>` elements without a nonce
  - Vendor-documented exceptions, such as Sentry Replay's `worker-src 'self' blob:` and Stripe's `https://*.js.stripe.com`
  - Sentry receives the reports through `report-uri` and `report-to` with the `Reporting-Endpoints` header, as Sentry's guide shows (browsers that support `report-to` ignore `report-uri`)
- A nonce CSP (`'nonce-{random}' 'strict-dynamic'`) rules out:
  - `cacheComponents` and `partialPrefetching`: a prerendered shell's scripts get no nonce, and the page doesn't hydrate
  - `ensureStatic`, ISR and CDN caching: every page has to be dynamic (`await connection()`)

## Background Jobs

- Vercel Cron (simple schedules)
- Vercel Workflows (the `workflow` package on the open-source Workflow SDK): long-running tasks and retries when deploying to Vercel. It needs the `@vercel/*` entry of `production.md` (Dependencies).
  - `next.config.ts` is wrapped in `withWorkflow()` from `workflow/next`, and the `proxy.ts` matcher excludes `.well-known/workflow/`
- or Inngest when not deploying to Vercel (Trigger.dev when tasks need long-running compute outside the app)
- Vercel Workflows and Inngest can't enqueue inside a DB transaction: a job that must not be lost goes through an outbox table that a cron job reads

## Realtime

- Pusher (Ably when message history or guaranteed delivery is needed)
- or Supabase Realtime when Supabase is the project's platform (Broadcast only, if auth is not from Supabase)

## Search

- Postgres full-text search + `pg_trgm`
- or Typesense or Meilisearch when typo tolerance and facets are needed

## File Uploads / Storage

- `react-dropzone` (UI)
- `react-easy-crop` (optional): image cropping
- Vercel Blob on Vercel, S3 elsewhere: uploads with `createPresignedPost` from `@aws-sdk/s3-presigned-post`, which fixes the content type and maximum size, downloads with `@aws-sdk/s3-request-presigner`
- `file-type`: the server's content check after upload, `fileTypeFromBuffer` on the file's first 4100 bytes (its default sample size)

## Email

- Resend + React Email (the `react-email` package; `@react-email/components` is deprecated)

## Payments

- Stripe (Paddle or Polar when a merchant of record should handle sales tax and VAT)

## AI

- `ai` (Vercel AI SDK 7, ESM-only) with AI Gateway as the default provider. It and `@ai-sdk/react` need the `@vercel/*` entry of `production.md` (Dependencies).
  - A tool that waits for the user's approval gets it signed (`experimental_toolApprovalSecret`, one secret for all instances): otherwise a client can approve a call the server never requested
- `@ai-sdk/openai`, `@ai-sdk/anthropic` or `@ai-sdk/google`: only for a direct connection without the Gateway
- `@ai-sdk/workflow` (optional): `WorkflowAgent` for long-running agents on Vercel Workflows; installed together with the `workflow` package
- `@ai-sdk/react` (optional): `useChat` for a chat interface (streaming, message state, tool calls)
- Streamdown (optional): for a chat interface
  - `@source "../../node_modules/streamdown/dist/*.js"` in `src/app/globals.css`, and the same for each Streamdown plugin: Tailwind otherwise leaves out its classes. The `../node_modules` path in its docs is for `app/` at the project root.

## CMS / Content

- `@next/mdx`: content in the repository
- or Sanity, when editors need a hosted CMS outside the repository
- or Payload CMS 3, when the CMS is the foundation of the project, with its own DB and auth
  - It supports Cache Components, which `create` turns on, only in part: its admin can go blank or loop ([#19268](https://github.com/payloadcms/payload/issues/19268), [#19954](https://github.com/payloadcms/payload/issues/19954))

## Internationalization

- `next-intl` + `next/root-params`: read the locale from root params, so caching keeps working (not available in Route Handlers and Server Actions)
- `NextIntlClientProvider` wraps the providers component in the server root layout, where it inherits the locale and time zone. Its `messages` lists only the namespaces client components need (`null` for none): it otherwise passes all of them.

## Dates

- `date-fns` v4 + `@date-fns/tz`, the latter only in code rendered in the browser: `TZDate` reads the current time, which fails the prerender

## Tables / Virtualization

- TanStack Table v9: `useTable` + explicit `tableFeatures`
  - Works with React Compiler, without `"use no memo"`
  - An own component whose only props are Table objects (`table`, `row`, `cell`, `column`, `header`) reads their state inside a `Subscribe` boundary: the compiler otherwise skips its re-render and, for example, a row's checkbox stays unchecked
  - Cells and headers render through the imported `FlexRender`, not the `table.FlexRender` of its docs, which Oxlint's `control-has-associated-label` doesn't count as a label
- TanStack Virtual: the compiler skips a component that calls `useVirtualizer` (its `incompatible-library` list). Put `// oxlint-disable-next-line react/incompatible-library -- <reason>` on the call: lint reports it even with `"use no memo"`.

## Charts

- Recharts
- or ECharts when charts render tens of thousands of points (canvas instead of SVG) or need types Recharts lacks (candlestick, geo maps, network graphs)

## Drag & Drop

- `@dnd-kit/react` (0.x: pin the exact version)

## Carousels / Sliders

- shadcn `carousel` (built on Embla, which comes with it)

## Rich Text / Editor

- Tiptap, through `next/dynamic` with `ssr: false` in a client component, or inside `Suspense`: its editor calls `Math.random()` while rendering, which fails `next build` under Cache Components

## Markdown

- `react-markdown` + `remark-gfm` (tables, checklists, strikethrough)
- or Streamdown when markdown is streamed from an LLM (see AI)

## Maps

- `@vis.gl/react-maplibre` + MapLibre GL
  - `maplibre-gl` 6 finds no worker in a bundle, and the map stays empty. Call `setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString())` in the client component.

## PDF

- `@react-pdf/renderer`; in the browser its layout engine, WebAssembly, needs `'wasm-unsafe-eval'` in the CSP's `script-src`

## PWA (optional)

- `app/manifest.ts` (built in): an installable app
- Serwist in configurator mode (`@serwist/next` + `@serwist/cli` + `serwist` + `esbuild`, dev dependencies): offline caching. The `build` script, `next build && serwist build`, builds `public/sw.js` from `src/sw.ts` with the options in `serwist.config.js`. `src/sw.ts` and `serwist.config.js` go into `entry` in `knip.json`, and `public/sw*` into `.gitignore`, as Serwist's guide says: the checks then skip the generated file.
  - `precachePrerendered: false`, and `/~offline` in `additionalPrecacheEntries`: by default the worker stores every prerendered page with the content of whoever is signed in when it installs, and shows it offline to the next user too.
  - Not `@serwist/turbopack`: with Cache Components its route bundles the worker on request, which fails in a deploy without the sources.

## CSV / Excel

- Papa Parse (CSV)
- `write-excel-file` / `read-excel-file` (xlsx, also works on the server); in the browser with `{ worker: false }`: the CSP blocks their `blob:` workers, and the export of a large sheet never finishes

## Consent

- `vanilla-cookieconsent`: the consent banner and preferences that react-web.md (Privacy) requires. Its accept and reject buttons have equal weight by default.
  - `CookieConsent.run()` in a client component's `useEffect`, rendered in the root layout
  - A script or embed that needs consent loads in its `onConsent` and `onChange` callbacks once `CookieConsent.acceptedCategory()` allows it (`CookieConsent.loadScript()` for a script)
  - The footer link calls `CookieConsent.showPreferences()`

## Analytics

- PostHog (product analytics, feature flags, session replay)
- or Vercel Analytics / Plausible when only visit tracking is needed
- Enable session replay in only one of Sentry or PostHog

## Testing

- Vitest 5 + `jsdom` + `@testing-library/react` + `@testing-library/user-event` + `@testing-library/jest-dom`: unit tests and client components
  - `jsdom` only through `// @vitest-environment jsdom` in component tests, not in the config: the env module refuses server variables wherever `window` exists, which breaks the Server Action and DAL tests
- `@vitest/coverage-v8`
- Testcontainers: Postgres for Server Action and DAL tests, started in `vitest.global-setup.ts`, where the Oxlint config allows `process.env`
  - The E2E test DB runs before `playwright test` starts, since Playwright starts `webServer` before its `globalSetup`: a `services:` container in CI, `docker compose` locally
  - Both use the image of the host's major (`postgres:18` on Neon)
- Playwright + `@axe-core/playwright` (e2e, async Server Components), run by the `e2e` script and set up by `create`
  - `playwright.config.ts` runs the tests in `e2e/` against `pnpm start` of the production build, never a running `pnpm dev` on the same port
  - A failed test leaves its trace in `test-results/`, which CI uploads as the `playwright-traces` artifact: `pnpm exec playwright show-trace <trace.zip>` opens it
  - The tests live outside `src/`, since the `test` script runs Vitest only there
- Lighthouse CI (`@lhci/cli`), run by `pnpm lighthouse`: each route's initial JS, compressed, against react-web.md's budget, on `next start` of the production build. Its `.lighthouseci/` report folder stays in `.gitignore`, or `pnpm lint` fails on it.
- Mock Service Worker 3 + `@faker-js/faker` (optional): only for projects with an external REST API; Orval generates handlers and factories for both

## Code Quality / Formatting

- Oxlint with its default `typescript`, `unicorn` and `oxc` plugins plus `react`, `nextjs`, `jsx-a11y`, `import`, `node` and `vitest`
  - The rules are in `config/standards/nextjs/oxlint.json`, which the project's `.oxlintrc.json` extends
  - `create` lists `src/shared/api/generated/` in `ignorePatterns` of the project's own `.oxlintrc.json`: Orval's output breaks the rules, and Oxlint ignores that key in a config it extends
  - The generated components in `src/shared/ui/` skip the rules their stock code breaks
  - `import/namespace` is off: TypeScript checks the same, and Oxlint resolves a package with a separate browser build to its server entry, so Sentry's `instrumentation-client.ts` fails it
  - `pnpm lint` fails on a disable comment that suppresses nothing or names no rule, so Payload's generated `payload-types.ts`, which starts with `/* eslint-disable */`, goes in `ignorePatterns` of `.oxlintrc.json`
- `oxlint-tsgolint`: type-aware rules on TS 7, including `no-floating-promises`
- Oxfmt (0.x: the Renovate preset pins the exact version), with its built-in Tailwind class sorting
  - `.oxfmtrc.json` from `create` turns `sortPackageJson` off, since `pnpm add` would leave a sorted `package.json` failing `pnpm lint`, and also sorts Tailwind classes inside `cn()` and `cva()`
  - It skips what `.gitignore` and its `ignorePatterns` list
- Knip 6
- Scripts: `lint`, `format`, `typecheck` (a separate step), `test`, `unused` and `e2e` in `package.json`
- `next analyze` or, during the production build, `next build --analyze` (optional): finds what pushes a route over its JS budget. `@next/bundle-analyzer` is only for webpack.

## Agent tooling (optional)

- Next.js DevTools MCP
- Skills from `vercel/next.js` via the skills CLI: `next-cache-components-optimizer`, `next-partial-prefetching-optimizer`, `next-bundle-optimizer`

## Git Hooks

- Lefthook, with the project's `lefthook.yml`: format, `typecheck` and lint before a commit, `lint` and `test` before a push, so a push needs Docker running

## CI

- GitHub Actions (the `lint`, `typecheck`, `test`, `unused`, `build` and `e2e` scripts). Only `build` catches Cache Components violations (`Suspense`, runtime data in cache).
- `.next/cache` kept between CI runs (persistent Turbopack build cache)
- Once the project has a `drizzle.config.ts`, a Pull Request whose schema change has no generated migration fails, since the step expects `pnpm db:generate` to report no schema changes

## Dependency Management

- Renovate

## Monitoring / Observability

- Sentry (`@sentry/nextjs`), which also receives Web Vitals from real users and CSP reports; `dataCollection` and, on the server, `beforeSend`, `beforeSendSpan` and `integrations` as `production.md` (Privacy) says
- `pino`: structured server logs, from a `server-only` module, with `` timestamp: () => `,"time":${Math.round(performance.timeOrigin + performance.now())}` ``: its default `Date.now()` fails the prerender of a static route
- `pino-pretty`: logs in development, piped in the `dev` script (`next dev | pino-pretty`), which Knip sees, unlike a `transport` target

## Deployment

- Vercel
- or Docker (`output: "standalone"`) + Coolify when self-hosting
  - For server.md: Route Handlers `/health` (liveness, no dependencies) and `/ready` (`SELECT 1` through the pool), and `KEEP_ALIVE_TIMEOUT` (milliseconds, read by the standalone `server.js`) above the proxy's idle timeout
  - server.md's drain needs `NEXT_MANUAL_SIG_HANDLE=true`: on `SIGTERM`, Next's own handler stops accepting connections at once and exits after the in-flight requests and `after()` callbacks. Instead, `register()` in `instrumentation.ts` imports a handler from a Node-only module: `/ready` returns 503 (a flag on `globalThis`), then after the proxy's drain time it closes the pool, sends what Sentry has queued (`await Sentry.close(2000)`) and exits.
  - With several instances or rolling deploys: `deploymentId` per release, one `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` for all instances, and the previous release's `_next/static` files kept, so open tabs can still load their chunks
  - With multiple instances, Redis via `cacheHandlers` for `"use cache"` and `cacheHandler` for ISR
  - The Docker build stage copies pnpm from the `ghcr.io/pnpm/pnpm:12` image: Node 26 images have no corepack
  - The final stage sets `ENV HOSTNAME=0.0.0.0`: `server.js` listens on `HOSTNAME`, which Docker sets to the container's ID, so a health check on `localhost` inside the container would fail
- or Cloudflare when the project's infrastructure is there
  - `@opennextjs/cloudflare`: check its peer range against your Next version
  - `proxy.ts` support is experimental, and Cache Components only partly work on workerd (opennextjs/opennextjs-cloudflare#1318)
  - Not vinext, which Cloudflare recommends: its README says it implements only part of the Cache Components that `create` turns on
