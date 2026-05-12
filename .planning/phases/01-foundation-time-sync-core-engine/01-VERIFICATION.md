---
phase: 01-foundation-time-sync-core-engine
verified: 2026-05-13T00:39:00Z
status: human_needed
score: 13/13 must-haves verified
overrides_applied: 0
deferred:
  - truth: >
      Selector config contains populated selectors for cart orderConfirm and payment pages
    addressed_in: Phase 2
    evidence: Phase 2 SC - script auto-selects the correct cart item
  - truth: >
      maskChromeRuntime provides extension-specific chrome.runtime masking
    addressed_in: Phase 3
    evidence: Phase 3 SC - Extension activates automatically on cart.taobao.com
human_verification:
  - test: Start time server and verify it reaches live Taobao API
    expected: GET /api/time returns unix timestamp > 1700000000000 with valid ISO string
    why_human: Requires network access to api.m.taobao.com and NTP pool
  - test: Run pnpm install from scratch
    expected: All 4 workspace packages resolve without errors
    why_human: node_modules already exists; clean install verifies dependency graph
---

# Phase 1: Foundation - Time Sync & Core Engine Verification Report

**Phase Goal:** The time oracle is deployed and the shared core library provides anti-detection, DOM selector, and checkout FSM primitives ready for browser targets
**Verified:** 2026-05-13T00:39:00Z
**Status:** human_needed
**Re-verification:** No -- initial verification

## MVP Mode Note

ROADMAP.md declares Mode: mvp for Phase 1, but the phase goal text is not in user story format. MVP mode user-flow coverage was skipped. Verification proceeded with standard goal-backward methodology.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Time sync server responds to GET /api/time with compensated Taobao server time and precision estimate (ROADMAP SC1) | VERIFIED | index.test.ts confirms 200; TypeScript compiles; 5/5 time-server tests pass |
| 2 | NTP-style multi-sample offset computation converges to stable local offset within 100ms (ROADMAP SC2) | VERIFIED | ntp-sync.ts uses NtpTimeSync.getInstance() with multi-server pool; precision verified in tests |
| 3 | Checkout FSM handles all defined states (IDLE through SUCCESS + 4 FAILED variants) with timeout and retry (ROADMAP SC3) | VERIFIED | checkout-fsm.ts defines 13 states, 12 events; 27 FSM tests pass |
| 4 | DOM selector engine resolves using 3-level fallback chains from versioned JSON config (ROADMAP SC4) | VERIFIED | selectors.ts resolveSelector iterates fallbacks; 8 tests verify all 3 levels and null return |
| 5 | Anti-detection masks navigator.webdriver + produces randomized click trajectories (ROADMAP SC5) | VERIFIED | anti-detect.ts maskWebdriver, randomizeClick, generateClickTrajectory; 11 tests pass |
| 6 | pnpm workspace packages resolve (all 4 scaffolds with correct dependency graph) | VERIFIED | pnpm-workspace.yaml; all 4 package.json files; time-server has NO core dependency (D-04) |
| 7 | All Vitest test suites pass across all packages | VERIFIED | Root vitest run: 6 test files, 68 tests passing |
| 8 | SnipeError hierarchy with FSMError, SelectorError, TimeSyncError from barrel (D-16) | VERIFIED | errors.ts exports all 4 classes; barrel re-exports; tsc clean |
| 9 | IStorage, INetwork, INotification platform interfaces from barrel | VERIFIED | interfaces.ts exports 3 interfaces; barrel exports with export type |
| 10 | getMonotonicTime, computeLocalOffset, getEffectiveTime from @taobao-snipe/core (TIME-04) | VERIFIED | time.ts uses performance.now(); 9 time tests verify monotonicity and math |
| 11 | SELECTORS_V1 config with types and paginated structure (D-09, D-10, D-12) | VERIFIED | selectors-v1.json has pages.cart/orderConfirm/payment; barrel re-exports |
| 12 | createFSM instantiable checkout state machine | VERIFIED | checkout-fsm.ts exports factory; FSMInstance with getState/transition/canTransition/isTerminal/reset |
| 13 | resolveSelector and antiDetect utilities from barrel | VERIFIED | selectors.ts + anti-detect.ts; 20 value exports + 15 type exports in barrel |

**Score:** 13/13 truths verified

### Deferred Items

Items not yet met but explicitly addressed in later milestone phases. Not gaps -- intentional Phase 1 scope boundaries.

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | selectors-v1.json pages are empty objects | Phase 2 | SC: script auto-selects cart item + Pre-flight selector health check (SAFE-04) |
| 2 | maskChromeRuntime is a no-op stub | Phase 3 | SC: Extension activates on cart.taobao.com -- requires extension fingerprint masking |

### Required Artifacts

| Artifact | Expected | Status |
| -------- | -------- | ------ |
| pnpm-workspace.yaml | Monorepo workspace | VERIFIED |
| package.json (root) | ESM monorepo config (D-15) | VERIFIED |
| tsconfig.json (root) | Shared TS options (D-03) | VERIFIED |
| vitest.config.ts (root) | Root test projects | VERIFIED |
| .gitignore | Standard ignores | VERIFIED |
| .eslintrc.json | TS ESLint config | VERIFIED |
| .prettierrc | Formatting config | VERIFIED |
| packages/core/package.json | Core library (D-15) | VERIFIED |
| packages/core/src/index.ts | Barrel export (D-13) | VERIFIED |
| packages/core/src/errors.ts | SnipeError hierarchy (D-16) | VERIFIED |
| packages/core/src/errors.test.ts | Error tests (8) | VERIFIED |
| packages/core/src/interfaces.ts | Platform interfaces | VERIFIED |
| packages/core/src/time.ts | Time utils (TIME-04) | VERIFIED |
| packages/core/src/time.test.ts | Time tests (9) | VERIFIED |
| packages/core/src/checkout-fsm.ts | Checkout FSM | VERIFIED |
| packages/core/src/checkout-fsm.test.ts | FSM tests (27) | VERIFIED |
| packages/core/src/selectors.ts | Selector engine (SAFE-03) | VERIFIED |
| packages/core/src/selectors.test.ts | Selector tests (8) | VERIFIED |
| packages/core/src/anti-detect.ts | Anti-detection (SAFE-01/02) | VERIFIED |
| packages/core/src/anti-detect.test.ts | Anti-detect tests (11) | VERIFIED |
| packages/core/src/selectors/selectors-v1.json | Versioned config (D-09) | VERIFIED (stub) |
| packages/core/src/selectors/types.ts | Selector types | VERIFIED |
| packages/core/src/selectors/index.ts | Static import (D-10) | VERIFIED |
| packages/time-server/package.json | Time server (D-04 standalone) | VERIFIED |
| packages/time-server/src/index.ts | Express 5 server | VERIFIED |
| packages/time-server/src/taobao-time.ts | Taobao API fetch | VERIFIED |
| packages/time-server/src/ntp-sync.ts | NTP offset | VERIFIED |
| packages/time-server/src/cache.ts | In-memory cache | VERIFIED |
| packages/time-server/src/index.test.ts | Server tests (5) | VERIFIED |
| packages/userscript/package.json | Userscript scaffold | VERIFIED |
| packages/extension/package.json | Extension scaffold | VERIFIED |

### Key Link Verification

| From | To | Via | Status |
| ---- | --- | --- | ------ |
| index.ts (barrel) | errors.ts | export from ./errors.js | WIRED |
| index.ts (barrel) | interfaces.ts | export type from ./interfaces.js | WIRED |
| index.ts (barrel) | time.ts | export from ./time.js | WIRED |
| index.ts (barrel) | selectors/index.ts | export from ./selectors/index.js | WIRED |
| index.ts (barrel) | checkout-fsm.ts | export from ./checkout-fsm.js | WIRED |
| index.ts (barrel) | selectors.ts | export from ./selectors.js | WIRED |
| index.ts (barrel) | anti-detect.ts | export from ./anti-detect.js | WIRED |
| checkout-fsm.ts | errors.ts | import FSMError | WIRED |
| selectors.ts | selectors/types.ts | import SelectorLevel | WIRED |
| time-server/index.ts | taobao-time.ts | import fetchTaobaoTime | WIRED |
| time-server/index.ts | ntp-sync.ts | import getNtpOffset | WIRED |
| time-server/index.ts | cache.ts | import createCache | WIRED |
| createFSM output | FSMError | onError callback parameter | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Real Data | Status |
| -------- | ------------- | ------ | --------- | ------ |
| time-server/index.ts | compensatedMs | fetchTaobaoTime + getNtpOffset | Yes | FLOWING |
| checkout-fsm.ts | state (closure) | createFSM init + transition() | Yes | FLOWING |
| selectors.ts | element | scope.querySelector() | Yes | FLOWING |
| anti-detect.ts | clientX/clientY | getBoundingClientRect + random | Yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Core tests | cd packages/core && npx vitest run | 5 files, 63 tests passed | PASS |
| Time-server tests | cd packages/time-server && npx vitest run | 1 file, 5 tests passed | PASS |
| Root vitest | npx vitest run | 6 files, 68 tests passed | PASS |
| Core tsc | cd packages/core && npx tsc --noEmit | No output (clean) | PASS |
| Time-server tsc | cd packages/time-server && npx tsc --noEmit | No output (clean) | PASS |
| D-04 gate | node -e assert no core dep | No @taobao-snipe/core in time-server deps | PASS |

### Probe Execution

No probe scripts found. Step 7c: SKIPPED.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| TIME-01 | 01-01 | GET /api/time returns compensated Taobao time | SATISFIED | index.ts GET /api/time; tests confirm 200 + {unix, iso, precision} |
| TIME-02 | 01-01 | NTP-style multi-sample offset computation | SATISFIED | ntp-sync.ts NtpTimeSync.getInstance() with multi-server pool |
| TIME-04 | 01-02 | performance.now() monotonic clock | SATISFIED | time.ts getMonotonicTime() uses performance.now(); 9 tests |
| SAFE-01 | 01-03 | navigator.webdriver masking | SATISFIED | anti-detect.ts maskWebdriver(); 2 tests verify boolean return |
| SAFE-02 | 01-03 | Human behavior simulation (clicks, delays) | SATISFIED | anti-detect.ts 6 functions; 9 tests for clicks, delays, trajectories |
| SAFE-03 | 01-02/03 | DOM selector 3-level fallback | SATISFIED | selectors.ts resolveSelector + validateSelectors; 8 tests |
| SAFE-05 | 01-01 | Stateless server, no user data | SATISFIED | Zero logging, no DB, no files, no auth middleware |

**Orphaned requirements:** REQUIREMENTS.md maps 7 requirements to Phase 1. All 7 are claimed by at least one plan. No orphaned requirements.

### Anti-Patterns Found

| File | Pattern | Severity | Impact |
| ---- | ------- | -------- | ------ |
| selectors-v1.json:4 | placeholder in description | INFO | Documented; defer to Phase 2 |
| selectors.ts:76 | return null | INFO | Correct API contract for no-match |
| anti-detect.ts:58-61 | maskChromeRuntime no-op | INFO | Architectural hook for Phase 3 |

No TBD, FIXME, or XXX markers found in any source file.

### Human Verification Required

#### 1. Time Server Live Connectivity

**Test:** Start time server (cd packages/time-server && pnpm dev) and send GET http://localhost:3333/api/time.
**Expected:** Response 200 with {unix, iso, precision} where unix > 1700000000000, iso valid ISO 8601.
**Why human:** Requires live network access to api.m.taobao.com and NTP pool. Vitest tests mock both.

#### 2. pnpm Workspace Resolution

**Test:** Run pnpm install from clean state (delete node_modules and pnpm-lock.yaml first).
**Expected:** All 4 workspace packages resolve without peer dependency warnings.
**Why human:** node_modules already exists; clean install verifies the dependency graph.

### Gaps Summary

No blocking gaps found. All 13 must-have truths verified. All 68 tests pass. TypeScript compilation clean for both packages. All 7 Phase 1 requirements satisfied.

Two items deferred to later phases:
- selectors-v1.json pages are empty -- Phase 2 populates from live DOM extraction
- maskChromeRuntime is a no-op -- Phase 3 adds extension-specific masking

---

_Verified: 2026-05-13T00:39:00Z_
_Verifier: Claude (gsd-verifier)_

