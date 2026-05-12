# Phase 1: Foundation - Time Sync & Core Engine - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-12
**Phase:** 01-foundation-time-sync-core-engine
**Areas discussed:** Monorepo Structure, Time Sync API, Selector Configuration, Core API Surface

---

## Monorepo Structure

| Option | Description | Selected |
|--------|-------------|----------|
| Flat packages/ layout | packages/core, packages/userscript, packages/extension, packages/time-server | ✓ |
| Scoped packages | @taobao-snipe/core, @taobao-snipe/userscript, etc. | |
| Core split into sub-modules | @core/fsm, @core/selectors, @core/anti-detect as separate packages | |

**User's choice:** Flat packages/ layout
**Notes:** Followed by decisions on workspace:* protocol, root tsconfig + per-package extends, time-server standalone.

| Sub-decision | Option | Selected |
|---|---|---|
| Inter-package deps | workspace:* protocol | ✓ |
| Inter-package deps | file: references | |
| TS config | Root base + per-package extends | ✓ |
| TS config | Independent per-package tsconfigs | |
| Time-server vs core | Standalone time-server | ✓ |
| Time-server vs core | Share core with time-server | |

---

## Time Sync API

| Option | Description | Selected |
|--------|-------------|----------|
| Simple GET /api/time | Returns {unix, iso, precision}, server handles NTP compensation | ✓ |
| NTP-style GET /api/sync | Returns {t1, t2} for client-side offset calculation | |
| Both endpoints | Maximum flexibility | |

**User's choice:** Simple GET /api/time
**Notes:** Followed by decisions on eager startup refresh, 503 on failure, rate limiting without auth.

| Sub-decision | Option | Selected |
|---|---|---|
| Poll strategy | Startup eager + periodic refresh (60s) | ✓ |
| Poll strategy | Lazy first-request | |
| Error handling | 503 + error JSON | ✓ |
| Error handling | Serve stale cache with degraded flag | |
| Auth/rate limiting | No auth, express-rate-limit (60/min) | ✓ |
| Auth/rate limiting | No auth, no rate limit | |
| Auth/rate limiting | Shared secret header | |

---

## Selector Configuration

| Option | Description | Selected |
|--------|-------------|----------|
| Versioned JSON config files | selectors-v1.json, selectors-v2.json, easy version swaps | ✓ |
| TypeScript objects in source | Type-safe, tree-shaken, requires rebuild to update | |
| Hybrid: TS defaults + JSON overrides | Best of both worlds | |

**User's choice:** Versioned JSON config files
**Notes:** Followed by decisions on bundled-at-build-time, 3-level fallback, page-based organization.

| Sub-decision | Option | Selected |
|---|---|---|
| Loading strategy | Bundled at build time | ✓ |
| Loading strategy | Fetched at runtime with bundle fallback | |
| Fallback depth | 3-level (data-* → text → partial class) | ✓ |
| Fallback depth | 2-level (data-* → text only) | |
| Organization | By page (cart, orderConfirm, payment) | ✓ |
| Organization | Flat by element role | |

---

## Core API Surface

| Option | Description | Selected |
|--------|-------------|----------|
| Single barrel export | import { ... } from '@taobao-snipe/core' | ✓ |
| Deep imports per module | import { ... } from '@core/fsm' | |
| Multiple entry points | Separate build entries per module | |

**User's choice:** Single barrel export
**Notes:** Followed by decisions on Vitest, ESM-only, custom error classes.

| Sub-decision | Option | Selected |
|---|---|---|
| Testing framework | Vitest | ✓ |
| Testing framework | Jest | |
| Module format | ESM-only | ✓ |
| Module format | Dual CJS/ESM | |
| Error strategy | Custom error classes (SnipeError hierarchy) | ✓ |
| Error strategy | Plain Error with message strings | |

---

## Claude's Discretion

None — all decisions were explicitly made by the user.

## Deferred Ideas

None — discussion stayed within phase scope.
