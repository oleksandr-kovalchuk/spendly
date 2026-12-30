# Common: Production Readiness

A checklist for the people who take a project to production; it doesn't load into agent sessions. Only the mobile store requirements at the end are rules: both React Native stacks and Capacitor point to them. pnpm, Node, Knip and their files are the Node.js stacks' tools; a stack on another package manager names its own in its `stack.md`.

## Environments

- Each project has separate local, staging and production environments, each with its own database and secrets.
- Web apps get a preview per Pull Request, on the staging backend or on its own database branch where the stack creates one (Neon in Next.js).
- Staging mirrors the production configuration. Production personal data never reaches other environments, and seed data is synthetic.
- Non-production web environments are protected (deployment protection or auth) and send `X-Robots-Tag: noindex`.

## Secrets

- Secrets live only in the platform's secret store, per environment: never in code, the repository or client bundles.
- CI scans the new commits of each Pull Request for live secrets with TruffleHog, as the stack's CI template does (GitHub secret scanning is paid on private repositories).
- A found secret is revoked: deleting it leaves it in the history.

## Privacy

- The project README lists the personal data the app stores: where, why and for how long.
- A scheduled job deletes or anonymizes personal data past its retention period, soft-deleted rows included.
- A user's data can be exported and erased on request, copies in file storage, email and monitoring tools included. Audit rows stay until their retention ends: they record who did what, the erasure included.
- Non-essential cookies and scripts (session replay, chat widgets, embeds) load only after opt-in through a consent tool; analytics run without cookies until consent.
- Sentry's personal data collection is off. Unset, Sentry 11 collects it, so `Sentry.init` sets `dataCollection`:
  - off: `userInfo`, `cookies`, `urlQueryParams` (it filters only auth- and token-like keys, so `?email=` would be sent), `databaseQueryData`, `queues` and the `genAI` inputs and outputs
  - `httpBodies: []`
  - `httpHeaders: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] }` for the IP headers
  - `@sentry/react-native`, on Sentry 10's core, keeps `sendDefaultPii: false` instead
- With Drizzle, a failed query's values are in the error message, from the line that starts with `params:` to the end. On the server, `Sentry.init` keeps them out:
  - `beforeSend` cuts that part from every `exception.values[].value`
  - `beforeSendSpan` cuts it from `attributes["sentry.status.message"]`
  - `integrations: [Sentry.onUnhandledRejectionIntegration({ mode: "none" })]`: otherwise Sentry also prints an unhandled rejection, values included, to stderr. It still reports it.
- The OpenTelemetry SDK exports query strings and those values too, so a span processor of the project's own comes first (`spanProcessors: [<own>, new BatchSpanProcessor({ exporter: new OTLPTraceExporter() })]`, from `@opentelemetry/sdk-trace`). Its `onEnd`:
  - deletes `url.query` and cuts `url.full` and `url.path` at the `?`
  - cuts the `params:` part from `status.message` and from the events' `exception.message` and `exception.stacktrace`
- For users in the EU, vendors that process personal data use EU regions and have a signed DPA.

## Observability

- Every deploy, and in mobile apps every build and OTA update, sets the release and environment in error monitoring. Source maps, where the build makes them, are uploaded there and not served publicly.
- Each production project has an uptime check and alerts with a named owner. On a self-hosted server, the check hits the readiness endpoint.
- Server metrics and alerts cover request rate, errors and latency per route, queue depth and failed jobs, and DB pool saturation.

## Backups and Recovery

- The database is managed with point-in-time recovery. RPO and RTO are written in the project README.
- A restore into a separate environment is rehearsed at least once a quarter.
- Object storage has versioning; volumes on self-hosted platforms have scheduled backups stored off the host.

## Dependencies

- `pnpm-workspace.yaml` sets `trustPolicy: no-downgrade`: an install fails when a package version has weaker publish trust evidence than its earlier releases.
  - `trustPolicyIgnoreAfter: 10080` limits the check to versions younger than 7 days: older ones, such as `semver@6.3.1` under `@babel/core`, predate provenance.
  - `ai`, `@ai-sdk/react`, `workflow` and `@vercel/functions` need `"@vercel/*"` in `trustPolicyExclude` before their install: Vercel publishes without the provenance of its earlier releases, so each release fails the install for its first 7 days.
  - Any other `trustPolicyExclude` entry has its reason in the Pull Request.
- `minimumReleaseAge: 1440`, in the same file, fails an install of a version younger than a day, which pnpm's default lets through. An urgent fix goes in `minimumReleaseAgeExclude`.
- The lockfile is committed; Node (LTS only) is pinned in `.nvmrc` and pnpm in `packageManager`.
- A bot updates dependencies, security updates first.
  - Its cooldown is at least 1 day (Renovate's `minimumReleaseAge`), as pnpm's.
  - Minor and patch updates of stable dev dependencies and lock file maintenance merge once CI passes; the rest gets a person's review.
- When `pnpm audit` fails:
  1. `pnpm audit --fix=update --audit-level=high` updates the vulnerable packages in the lockfile.
  2. For what it leaves, `pnpm audit --fix --audit-level=high` adds overrides to `pnpm-workspace.yaml`, and a patch released inside the cooldown to `minimumReleaseAgeExclude`. Narrow an override that moves a package to another major to that package: `"@node-minify/core>glob": "^10.5.0"`, not `glob@>=10.2.0 <10.5.0: ^12.0.0`.
  3. Without a fix in that major, or for code the app never runs (a CLI, Firestore's Node.js transport in React Native), the advisory goes in `audit.ignore` in `pnpm-workspace.yaml` (`pnpm audit --ignore <GHSA id>`) with the reason in a comment.
- An override is removed by hand once the package updates. With the prune settings in that file, pnpm drops the rest: on install, the `minimumReleaseAgeExclude` and `trustPolicyExclude` entries the lockfile no longer needs; on `pnpm audit --fix`, the `audit.ignore` entries of advisories no longer reported.

## CI and Releases

- `main` blocks force pushes and deletion; the developer pushes to it directly, and CI checks each push.
- CI on every Pull Request: lint, typecheck, tests, Knip, the build where the stack has one, the secret scan and `pnpm audit --prod --audit-level=high`.
- The GitHub dependency graph and Dependabot alerts are on: Renovate opens security update PRs from those alerts.
- Dependabot security updates stay off while Renovate runs, or each fix comes twice. Without the Renovate app they are on, since nothing else opens those PRs.
- Renovate's rules are in the project's own `renovate.json`.
- Workflows set `permissions` to the minimum they need, per workflow or job (`contents: read` by default).
- `actions/checkout` sets `persist-credentials: false` unless a later step pushes, so the token isn't left on disk while dependency code runs.
- Actions are pinned to a full commit SHA with the version in a comment; the Renovate preset pins and updates them.
- `pull_request_target` and `workflow_run` workflows never check out or run code from the Pull Request.
- Deploys and cloud access use OIDC where the platform supports it, not long-lived keys in secrets.
- The project README lists its critical user flows; each has an E2E test, run in CI.
- Before a release, the critical flows get a manual pass with a screen reader and keyboard or switch control; on mobile, with VoiceOver and TalkBack and an enlarged system font.
- Web projects have performance budgets from their stack rules, checked in CI or monitoring; mobile apps, the budgets in Mobile Releases.

## Mobile Releases (React Native, Capacitor)

- Cold-start time to interactive has a budget in the project README, measured with a release build on a named low-end Android reference device and tracked in Sentry's app start data.
- The per-platform JS bundle size has a budget, checked before each release: from `pnpm expo export` with Expo Atlas showing what grew, or `pnpm build` in React Native (bare); in Capacitor, the web project's own budget.
- JS-only changes may ship as OTA updates where the app has them: always with Expo, by choice with EAS Update in React Native (bare) or a web build service in Capacitor. Any native change, and every change of an app without OTA, requires a new store build.
- OTA updates carry only fixes and minor changes consistent with the reviewed binary (App Store Review Guideline 2.5.2); new features go through store review.
- An OTA update is published from CI to a preview channel first and tested there on a build identical to the store one.
- A production update rolls out by percentage (`eas update --rollout-percentage`) and goes to 100% (`eas update:edit`) only after its crash-free check in Sentry passes. A bad one is reverted with `eas update:revert-update-rollout` during its rollout, and rolled back with `eas update:rollback` after it reaches 100%.
- A store build goes to TestFlight and the Play internal testing track first and is verified as a release build on real iOS and Android devices, not only in a simulator.
- A personal Google Play developer account created after 13 November 2023 needs a closed test with at least 12 testers, opted in for 14 days in a row, before its first production release.
- Store releases use App Store phased release and a Google Play staged rollout, halted on a regression.
- Crash-free users and the ANR rate have thresholds, at least as strict as Google Play's Android vitals bad behavior thresholds. They gate promoting an update or widening a store rollout; slow and frozen frames are reviewed before a rollout is widened.
- Each release, the privacy manifests (`ios.privacyManifests`, or `PrivacyInfo.xcprivacy` in a bare or Capacitor app, and those of the SDKs) and the store data declarations are reviewed against what the app and its SDKs actually collect.
- The Expo SDK and build image, or React Native or Capacitor and the build machines' Xcode, are upgraded before Apple's yearly minimum Xcode / SDK requirement for uploads and Google Play's yearly target API level deadline.

## Store and App Requirements (React Native, Capacitor)

Rules for the app's code and builds, whatever the backend; the `rules.md` of both React Native stacks and Capacitor points here.

- An app with account creation lets users delete their account in the app and declares a public web URL for deletion requests in the Google Play Data safety form.
- Account deletion deletes the user's data on the server, not only the local session.
- Deleting an account that used Sign in with Apple revokes its Apple tokens via Apple's REST API (`/auth/revoke`).
- The app and both store listings link to the privacy policy.
- Personal data goes to a third-party AI only after the user agrees to it in the app (App Store Review Guideline 5.1.2), and AI output can be reported in the app (Google Play's AI-Generated Content policy).
- User-generated content, AI-generated included, can be filtered and reported and its authors blocked, and the app shows contact details (App Store Review Guideline 1.2).
- From v1.0, the app checks a remote minimum supported version, for both the store build and the OTA update it runs, on start and on return to the foreground; below it, a blocking update screen sends the user to the store or applies the update.
- The API stays compatible with every app version at or above the minimum supported version; a breaking change raises the minimum first.
- Expo: `runtimeVersion` uses the `fingerprint` policy, so an update doesn't land on an incompatible build; a version bump alone doesn't change the runtime.
- Build numbers increment automatically on build; a person raises the version.
- Monitoring catches JS errors, native crashes, ANRs (Android) and App Hangs (iOS); Sentry's ANR and App Hang tracking stays on.
- The App Tracking Transparency prompt is shown, and tracking allowed, before any SDK that tracks users across apps initializes.
- Digital goods and subscriptions only via in-app purchase; physical goods and services via a regular payment provider.
- An app with in-app purchases has a Restore Purchases action.
- Entitlements are checked on the server (store server notifications or RevenueCat webhooks), not only in the app.
- Expo: an SDK upgrade follows that SDK's upgrade guide, runs `pnpm expo install --fix` and `expo-doctor`, and is verified with release builds on both platforms.
