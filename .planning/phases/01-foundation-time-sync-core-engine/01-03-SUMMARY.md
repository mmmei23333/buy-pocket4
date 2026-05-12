---
phase: 01-foundation-time-sync-core-engine
plan: 03
subsystem: core-engine
tags: [checkout-fsm, selector-engine, anti-detection, vitest]

requires: [01-02]
provides:
  - Checkout finite state machine with 13 states, 12 events, timeout, and retry
  - DOM selector engine with 3-level fallback chain (data-attr, text, class)
  - Anti-detection utilities masking webdriver and simulating human mouse behavior
  - Full barrel export surface for @taobao-snipe/core
affects: [02-userscript, 03-extension]

tech-stack:
  patterns:
    - Finite state machine with per-state timeout and retry exhaustion
    - 3-level selector fallback priority (data-attr > text > class per D-11)
    - Exponential delay distribution for anti-bot timing patterns
    - Linear trajectory interpolation with jitter for click simulation
    - Single barrel export with tree-shaking (D-13)

key-files:
  created:
    - packages/core/src/checkout-fsm.ts
    - packages/core/src/checkout-fsm.test.ts
    - packages/core/src/selectors.ts
    - packages/core/src/selectors.test.ts
    - packages/core/src/anti-detect.ts
    - packages/core/src/anti-detect.test.ts
  modified:
    - packages/core/src/index.ts

key-decisions:
  - onError callback fires only on terminal retry exhaustion, not on every invalid transition
  - MouseEvent constructor omits view parameter for jsdom v26 compatibility
  - navigator.webdriver access uses double-cast via unknown for strict TypeScript
  - FSM timeout auto-fires ERROR_TIMEOUT through normal transition mechanism

duration: 26m
completed: 2026-05-12
---

# Phase 01 Plan 03: Core Library Completeness Summary

Checkout FSM with 13 states and timeout/retry, 3-level fallback selector engine, anti-detection utilities -- 63 Vitest tests pass, TypeScript compilation clean.

## Performance

- **Duration:** ~26 min
- **Started:** 2026-05-12T15:59:43Z
- **Completed:** 2026-05-12T16:25:21Z
- **Tasks:** 3
- **Files modified/created:** 7 (6 new, 1 modified)

## Accomplishments

- Implemented checkout FSM with 13 states (IDLE through SUCCESS + 4 FAILED_* variants) and 12 events per ARCHITECTURE.md Pattern 2, with per-state timeout and retry exhaustion
- Built DOM selector engine with 3-level fallback chain (data-attr, text-content, partial-class) per D-11, including pre-flight validateSelectors utility for SAFE-03
- Created anti-detection utilities: maskWebdriver (SAFE-01), randomizeClick + exponentialDelay + createHumanMouseEvent + generateClickTrajectory (SAFE-02)
- 63 Vitest tests passing across all core modules (8 errors + 9 time + 27 FSM + 8 selectors + 11 anti-detect)
- TypeScript compilation: npx tsc --noEmit passes for packages/core
- Full barrel export: 16 value exports, 13 type exports covering all core primitives
- SAFE-01 verified: maskWebdriver overrides navigator.webdriver to false
- SAFE-02 verified: randomizeClick, exponentialDelay, createHumanMouseEvent, generateClickTrajectory all tested
- SAFE-03 verified: resolveSelector with 3-level fallback and validateSelectors pre-flight check

## Task Commits

1. **Task 1: Implement checkout FSM** - 770eafa (feat) -- 27 tests
2. **Task 2: Implement selector engine** - 7aa91a9 (feat) -- 8 tests
3. **Task 3: Implement anti-detection utilities** - 7b1918f (feat) -- 11 tests

## Files Created/Modified

- packages/core/src/checkout-fsm.ts -- FSM with CheckoutState, CheckoutEvent, TransitionMap, createFSM()
- packages/core/src/checkout-fsm.test.ts -- 27 Vitest tests (jsdom environment for fake timers)
- packages/core/src/selectors.ts -- resolveSelector(), validateSelectors() with SelectorResolution type
- packages/core/src/selectors.test.ts -- 8 Vitest tests (jsdom environment for DOM queries)
- packages/core/src/anti-detect.ts -- maskWebdriver, maskChromeRuntime, randomizeClick, createHumanMouseEvent, exponentialDelay, generateClickTrajectory
- packages/core/src/anti-detect.test.ts -- 11 Vitest tests (jsdom environment for navigator/MouseEvent)
- packages/core/src/index.ts -- Barrel export updated with FSM, selectors, and anti-detect exports

## Decisions Made

- onError callback fires only on terminal retry exhaustion -- regular invalid transitions throw FSMError for caller handling; onError is for terminal conditions
- MouseEvent constructor omits view parameter -- defaults to null in both jsdom v26 and real browsers, avoiding jsdom strict isWindow check
- navigator.webdriver access uses double-cast via unknown -- TypeScript strict mode requires explicit widening for dynamic property access on Navigator
- FSM timeout fires ERROR_TIMEOUT through normal transition() call -- states with explicit ERROR_TIMEOUT transitions move gracefully; states without rely on retry counter exhaustion
- retry counter resets on every successful transition -- gives each step a fresh slate of retry attempts

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] onError called for every invalid transition instead of only on terminal exhaustion**
- **Found during:** Task 1 verification (test run)
- **Issue:** onError callback fired for every invalid transition attempt (3 calls instead of 1)
- **Fix:** Removed onError call for non-exhausted retries. onError now fires only when retryCount exceeds maxRetries and FSM transitions to FAILED_TIMEOUT
- **Files:** packages/core/src/checkout-fsm.ts
- **Commit:** 770eafa (applied before commit)

**2. [Rule 3 - Blocking] jsdom v26 rejects MouseEvent constructor with view: window**
- **Found during:** Task 3 verification (test run)
- **Issue:** jsdom v26 internal isWindow check fails on global window, rejecting "member view is not of type Window"
- **Fix:** Omitted view parameter from MouseEvent constructor; defaults to null valid in both environments
- **Files:** packages/core/src/anti-detect.ts
- **Commit:** 7b1918f (applied before commit)

**3. [Rule 3 - Blocking] TypeScript TS2352 on navigator cast to Record<string, unknown>**
- **Found during:** Task 3 TypeScript compilation check
- **Issue:** Direct cast from Navigator to Record<string, unknown> flagged by strict type checking
- **Fix:** Changed to double-cast: navigator as unknown as Record<string, unknown>
- **Files:** packages/core/src/anti-detect.ts
- **Commit:** 7b1918f (applied before commit)

---

**Total deviations:** 3 auto-fixed (1 bug, 2 blocking)
**Impact on plan:** All auto-fixes necessary for test passing and TypeScript compilation. No scope creep.

## Known Stubs

- maskChromeRuntime(): no-op placeholder for Phase 3 extension-specific chrome.runtime masking. Returns undefined. Architectural hook for extension build variants.
- selectors-v1.json: pages remain empty objects -- populated in Phase 2 from live DOM extraction. resolveSelector and validateSelectors are fully functional but operate on empty config until Phase 2.

Both stubs are deliberate: maskChromeRuntime is an architectural hook, and selector config population is Phase 2 scope per the plan.

## Threat Flags

No new security surface beyond what the plan threat_model covers:
- maskWebdriver uses try/catch with graceful false return for read-only properties (T-03-01)
- createHumanMouseEvent does not set isTrusted -- incompatibility documented per Pitfall 6 (T-03-02)
- FSM maxRetries cap at 2 prevents unbounded retry loops (T-03-03)
- SelectorResolution carries only element reference and selector string -- no user data (T-03-04)
- Synthetic event injection is the core mechanism, runs in page context with user consent (T-03-05)

## Requirements Completed

- SAFE-01: maskWebdriver function exported and tested
- SAFE-02: randomizeClick, exponentialDelay, createHumanMouseEvent, generateClickTrajectory exported and tested
- SAFE-03: resolveSelector with 3-level fallback (D-11) and validateSelectors exported and tested

## Self-Check: PASSED

- TypeScript compilation: PASS (npx tsc --noEmit, zero errors)
- Vitest tests: 63/63 PASS (5 test files)
- Barrel export: 16 value exports + 13 type exports with full type resolution
- Commits: 3 commits verified in git log: 770eafa, 7aa91a9, 7b1918f
- Files: all 7 files verified on disk

---
*Phase: 01-foundation-time-sync-core-engine*
*Plan: 03*
*Completed: 2026-05-12*
