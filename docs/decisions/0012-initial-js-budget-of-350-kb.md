# 0012: Initial JS budget of 350 KB per route

Status: accepted; supersedes [0008](0008-initial-js-budget-of-300-kb.md)

## Decision

The project's initial JS budget rises to 350 KB (358,400 bytes) compressed per route. CI checks it the same way as before: Lighthouse CI (`pnpm lighthouse`, `lighthouserc.json`), `resource-summary:script:size` for sign-in, sign-up, Overview, Transactions and Categories against `next start` of the production build.

Measured by that check after the Overview got its spending trend, income breakdown and one Add menu:

| Route                                       | Before | After  |
| ------------------------------------------- | ------ | ------ |
| `/en`, `/en/transactions`, `/en/categories` | 298 KB | 326 KB |

## Why

- The signed-in screens had ~2 KB of headroom left under 300 KB, so any new feature on them failed the check.
- Of the +28 KB, about 20 KB is Base UI's `Menu` behind the Add menu (keyboard navigation, typeahead, submenus); the rest is the trend, the breakdown and its full-list sheet. Without the menu the screens would still be over 300 KB.
- The bigger cut, loading the add-transaction sheet's code only on the first press of Add (~205–244 KB, see 0008), delays the form's first open on mobile data and is separate work.

## Consequences

- The signed-in screens have ~24 KB of headroom; a change that adds more fails CI and needs a smaller bundle or a new decision.
- The Core Web Vitals targets of react-web.md still apply; if field data shows LCP or INP over them, defer the add-transaction sheet's code as 0008 describes.
