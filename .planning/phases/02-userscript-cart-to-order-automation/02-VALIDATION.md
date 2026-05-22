---
phase: 02
slug: userscript-cart-to-order-automation
status: implemented_human_needed
nyquist_compliant: true
wave_0_complete: true
updated: 2026-05-14
---

# Phase 02 — Validation Status

Phase 02 implementation is complete according to automated checks and phase verification, but live browser validation is still required before calling the userscript production-ready.

## Automated Checks

| Check | Command | Status |
|-------|---------|--------|
| Unit/integration tests | `pnpm test` | PASS — 22 files, 221 tests |
| Build | `pnpm -r build` | PASS — userscript bundle generated |
| Lint | `pnpm lint` | PASS — ESLint 9 flat config |

## Coverage

| Area | Evidence | Status |
|------|----------|--------|
| Userscript install/build | `packages/userscript/vite.config.ts`, `dist/taobao-snipe.user.js` | Automated PASS |
| Floating panel/config/countdown | `panel/`, `config-form.ts`, `countdown.ts` tests | Automated PASS |
| Time sync polling | `time-sync-client.ts` tests | Automated PASS |
| Cart scanning and target matching | `cart-scraper.ts` tests | Automated PASS |
| Checkout orchestration | `orchestrator.ts` tests | Automated PASS |
| Pre-flight dashboard | `preflight.ts` tests | Automated PASS |
| Result banner/sound/notification | `result-banner.ts`, `sound.ts` tests | Automated PASS |

## Manual Verifications Still Required

| Behavior | Requirement | Why Manual |
|----------|-------------|------------|
| Install `.user.js` in Tampermonkey and open `cart.taobao.com` | EXT-01 | Requires real Tampermonkey runtime |
| Confirm panel renders, drags, minimizes, and persists position | CART-06 | Requires browser interaction |
| Configure SKU, quantity, target time and refresh page | CART-01 | Requires GM storage in Tampermonkey |
| Verify T-5min pre-flight checks on a logged-in Taobao cart | SAFE-04 | Requires live Taobao session and DOM |
| Verify selector fallbacks against current Taobao cart/order pages | CART-02, CART-04 | Taobao DOM is time-sensitive |
| Run one low-risk end-to-end checkout dry run | CART-03, CART-04, CART-05 | Requires real cart navigation |

## Notes

- Automated checks prove the code paths are wired and testable.
- Live Taobao DOM and Tampermonkey behavior remain external dependencies and can drift.
- Payment automation is not covered by Phase 02 and remains Phase 04 scope.
