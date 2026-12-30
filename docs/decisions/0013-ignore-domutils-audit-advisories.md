# 0013: Ignore two domutils audit advisories

Status: accepted

## Decision

`pnpm audit` ignores GHSA-42h4-gpjh-8xhf (`removeSubsets()`) and GHSA-67qx-9g9r-35qr (`getFeed()`) through `audit.ignore` in `pnpm-workspace.yaml`.

## Why

- Both are high severity, so CI's `pnpm audit --prod --audit-level=high` fails. domutils comes in through `react-email` and `resend` > `@react-email/render` > `html-to-text` > `htmlparser2` 10.
- The fix is only in domutils 4.1, an ESM-only major for `htmlparser2` 12; `html-to-text` still needs `htmlparser2` 10 with domutils 3.
- `html-to-text` calls neither function, and it converts only the app's own email template, never HTML from a user.

## Consequences

- Both stay hidden from CI until the ignores are removed: do it once `html-to-text` moves to `htmlparser2` 12.
