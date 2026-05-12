# Phase 1: Foundation - Time Sync & Core Engine - Context

**Gathered:** 2026-05-12
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers two deployable units:

1. **Time Sync Server** (`packages/time-server/`) — A stateless Express 5 Node.js server that polls Taobao's timestamp API, applies NTP-style compensation, and exposes `GET /api/time` returning `{unix, iso, precision}`. Deployed to free-tier hosting (Railway/Fly.io). No auth required, simple rate limiting.

2. **Shared Core Library** (`packages/core/`) — Platform-agnostic TypeScript library providing: checkout finite state machine, DOM selector engine with fallback chains, anti-detection utilities, and abstract platform interfaces (IStorage, INetwork, INotification). Consumed by packages/userscript/ and packages/extension/ via `workspace:*`.

Everything else (userscript, extension, payment) depends on these foundations.
</domain>

<decisions>
## Implementation Decisions

### Monorepo Structure
- **D-01:** Flat `packages/` layout — `packages/core`, `packages/userscript`, `packages/extension`, `packages/time-server`. One npm package per deployable.
- **D-02:** Inter-package dependencies use `workspace:*` protocol (pnpm). Core consumed as `"@taobao-snipe/core": "workspace:*"`.
- **D-03:** Root `tsconfig.json` with shared `compilerOptions`, per-package `tsconfig.json` extends root.
- **D-04:** Time-server is standalone — does NOT depend on `packages/core`. Own time offset math in a few dozen lines. Avoids coupling server-side deployment to browser-targeted core.

### Time Sync API
- **D-05:** `GET /api/time` returns `{unix: number, iso: string, precision: number}`. Server handles all NTP compensation internally. Simple client: fetch and use.
- **D-06:** Startup eager fetch + periodic 60s background refresh. First request always fast.
- **D-07:** When Taobao API unreachable → return HTTP 503 with `{error: "time_unavailable", message: "..."}`. No stale cache fallback — explicit failure for timing-critical use.
- **D-08:** No authentication. `express-rate-limit` at 60 req/min per IP.

### Selector Configuration
- **D-09:** Versioned JSON config files: `selectors-v1.json`, `selectors-v2.json`. Easy to swap versions when Taobao DOM changes.
- **D-10:** Bundled at build time via static import. No runtime fetch for v1 — rebuild to update selectors.
- **D-11:** 3-level fallback priority per selector: `data-*` attributes → text content matching → partial CSS class match. Each critical element gets 3-4 fallback selectors.
- **D-12:** Selectors organized by page: `{ cart: {...}, orderConfirm: {...}, payment: {...} }`. Matches FSM page navigation.

### Core Library API Surface
- **D-13:** Single barrel export — `import { createFSM, resolveSelector, antiDetect, ... } from '@taobao-snipe/core'`. Tree-shaking handles unused code.
- **D-14:** Vitest for testing. Vite-native, TypeScript out of the box, jest-compatible API.
- **D-15:** ESM-only (`"type": "module"`). Node 22 + Vite both handle ESM natively. No dual-package hazard.
- **D-16:** Custom error hierarchy: `SnipeError` base class with `FSMError`, `SelectorError`, `TimeSyncError` subclasses. Each carries an error code for UI-level user-facing messages.

### Claude's Discretion
No areas explicitly deferred to Claude — all decisions captured above.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Definition
- `.planning/PROJECT.md` — Project scope, constraints, key decisions (browser-side, cart path, dual distribution, anti-detection approach)
- `.planning/REQUIREMENTS.md` — 24 v1 requirements mapped to phases; Phase 1 covers TIME-01, TIME-02, TIME-04, SAFE-01, SAFE-02, SAFE-03, SAFE-05
- `.planning/ROADMAP.md` — Full 4-phase roadmap with success criteria per phase

### Research (Phase 1 planning decisions grounded in these)
- `.planning/research/ARCHITECTURE.md` — Adapter pattern, checkout FSM design, compensated time proxy pattern
- `.planning/research/PITFALLS.md` — 5 critical pitfalls: CAPTCHA triggers, DOM selector brittleness, HTTP time sync precision ceiling, payment silent failures, pre-event rate limiting
- `.planning/research/STACK.md` — Technology stack decisions: TypeScript ^6.0.3, Vite ^8.0.12, pnpm workspaces, vite-plugin-monkey ^8.0.5, @crxjs/vite-plugin ^2.4.0, Express ^5.2.0, ntp-time-sync ^0.5.0

### Project Conventions
- `CLAUDE.md` — Project conventions, technology stack constraints, what NOT to use
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
None — greenfield project. No existing source code to reuse.

### Established Patterns
None yet — conventions will emerge during Phase 1 implementation.

### Integration Points
- `packages/core/` exports consumed by `packages/userscript/` and `packages/extension/` via `workspace:*`
- `packages/time-server/` is independently deployed, called by userscript/extension via `GM_xmlhttpRequest` / `fetch`
- Selector JSON files live in `packages/core/src/selectors/` and are statically imported
</code_context>

<specifics>
## Specific Ideas

No specific visual or behavioral references provided — open to standard approaches informed by research.
</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.
</deferred>

---

*Phase: 01-foundation-time-sync-core-engine*
*Context gathered: 2026-05-12*
