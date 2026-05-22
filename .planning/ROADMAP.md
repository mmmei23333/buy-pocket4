# Roadmap: 淘宝抢购助手 (Taobao Snipe Helper)

## Overview

Four phases deliver the complete browser-side Taobao auto-purchase sniping tool. Phase 1 builds the foundation — a time sync server and a platform-agnostic core library with anti-detection primitives, selector engine, and checkout state machine. Phase 2 is the primary deliverable: a Tampermonkey userscript that takes the user from cart to completed order at the target millisecond, with pre-flight validation and real-time countdown. Phase 3 wraps the proven core as a Chrome Extension for non-technical users. Phase 4 handles the fragile payment step — auto-paying when possible, alerting the user when manual action is needed.

## Phases

- [x] **Phase 1: Foundation - Time Sync & Core Engine** - Time oracle server + shared core library (FSM, selectors, anti-detection) (completed 2026-05-12)
- [x] **Phase 2: Userscript - Cart-to-Order Automation** - Tampermonkey script with full checkout flow and pre-flight validation (completed 2026-05-14; pending live Taobao human verification)
- [x] **Phase 3: Chrome Extension - Dual Distribution** - MV3 extension with Chrome adapters, popup config, full runtime parity (completed 2026-05-19)
- [x] **Phase 4: Payment - Auto-Payment** - Payment processor with priority chain, scenario detection, full test coverage (completed 2026-05-19)

## Phase Details

### Phase 1: Foundation - Time Sync & Core Engine
**Goal**: The time oracle is deployed and the shared core library provides anti-detection, DOM selector, and checkout FSM primitives ready for browser targets
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: TIME-01, TIME-02, TIME-04, SAFE-01, SAFE-02, SAFE-03, SAFE-05
**Success Criteria** (what must be TRUE):
  1. Time sync server responds to GET /api/time with compensated Taobao server time and precision estimate in milliseconds
  2. NTP-style multi-sample offset computation converges to a stable local offset within 100ms of ground truth (verifiable via test suite)
  3. Checkout FSM handles all defined states (IDLE, READY, SELECTING, CHECKOUT, CONFIRM, SUCCESS, FAILED variants) with timeout and retry transitions
  4. DOM selector engine resolves target elements using 3-level fallback chains (data-attributes, text content, partial class match) from versioned JSON config
  5. Anti-detection utilities mask navigator.webdriver and produce randomized click trajectories with configurable coordinate spread
**Plans:** 3/3 plans complete

Plans:
**Wave 1**
- [x] 01-01-PLAN.md -- Monorepo scaffold + Time server Walking Skeleton (TIME-01, TIME-02, SAFE-05)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 01-02-PLAN.md -- Core library foundation: error hierarchy, time client, platform interfaces, selector config (TIME-04, SAFE-03)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 01-03-PLAN.md -- Core library completeness: checkout FSM, selector engine, anti-detection utilities (SAFE-01, SAFE-02, SAFE-03)

### Phase 2: Userscript - Cart-to-Order Automation
**Goal**: User can install the Tampermonkey script, configure a target purchase, and the tool automatically completes the cart-to-order flow at the precise target time
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: CART-01, CART-02, CART-03, CART-04, CART-05, CART-06, TIME-03, SAFE-04, EXT-01
**Success Criteria** (what must be TRUE):
  1. User can install the .user.js script via Tampermonkey and the floating control panel appears on cart.taobao.com
  2. User can configure target SKU, quantity, and purchase time in the floating panel (settings persist via GM_setValue)
  3. Countdown displays with millisecond precision, synced to time server, and re-syncs every second during the final countdown
  4. At target time, script auto-selects the correct cart item and completes checkout plus order submission without user interaction
  5. Result notification clearly shows one of: order success, stock sold out, risk-control block, or network error
  6. Pre-flight validation (triggered at T-5min) checks login session, selector health, and time sync status, with visual warnings for any issue
**Plans:** 3 plans

Plans:
**Wave 1**
- [x] 02-01-PLAN.md -- Panel UI, config form, countdown display, GM adapters, time sync client (CART-01, CART-06, TIME-03, EXT-01)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 02-02-PLAN.md -- Cart scraper, FSM checkout orchestrator, result banner, sound alerts, main.ts wiring (CART-02, CART-03, CART-04, CART-05)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 02-03-PLAN.md -- Pre-flight dashboard, selector population for cart and orderConfirm pages, wiring (SAFE-04)
**UI hint**: yes

### Phase 3: Chrome Extension - Dual Distribution
**Goal**: Non-technical users can install the Chrome Extension and get the same cart-to-order sniping capability as the userscript, powered by the same core library
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: EXT-02, EXT-03, EXT-04
**Success Criteria** (what must be TRUE):
  1. User can install the Chrome Extension from a .zip file and open the popup to see a config panel matching the userscript experience
  2. Extension activates automatically on cart.taobao.com with the floating control panel, no manual trigger needed
  3. Extension completes the full checkout flow with parity to the userscript (same core logic, chrome.* storage/network adapters)
  4. Extension configuration persists via chrome.storage.local and survives browser restarts
**Plans**: TBD
**UI hint**: yes

**Current note:** MV3/CRXJS scaffold, popup config persistence, and content-script status panel were added in quick task `260514-poe`. Chrome storage, network, and notification adapters plus extension adapter tests were added in quick task `260514-q78`. Shared time sync runtime and extension sync status display were added in quick task `260514-sd2`. Shared config contract/default/validation helpers were added in quick task `260514-sj9`, followed by shared `SnipeConfigStore` in quick task `260514-sln`. ZIP packaging was added in quick task `260514-soa`. Full userscript runtime parity and CRX signing remain pending.

### Phase 4: Payment - Auto-Payment & Polish
**Goal**: After order creation, the tool handles payment automatically when possible and guides the user with clear prompts when manual intervention is required
**Mode:** mvp
**Depends on**: Phase 2 (Phase 3 is a parallel distribution track, not a hard dependency for payment)
**Requirements**: PAY-01, PAY-02, PAY-03, PAY-04, PAY-05
**Success Criteria** (what must be TRUE):
  1. After order submission, the tool automatically enters the payment page and identifies the active payment scenario (password-free, password, QR code)
  2. Password-free payments complete automatically — the order transitions from unpaid to paid without user action
  3. Payment priority chain executes in order: password-free, then Huabei, then Yu'ebao, then balance — falling through gracefully when a method is unavailable
  4. When password or QR code is required, user receives a prominent 15-second countdown notification with clear action instructions
  5. Payment result is displayed unambiguously: paid, pending payment (awaiting user action), or failed with a specific reason (e.g., insufficient balance, risk rejection)
**Plans**: TBD

## Progress

**Overall:** 100% (4/4 phases complete)

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation - Time Sync & Core Engine | 3/3 | Complete | 2026-05-12 |
| 2. Userscript - Cart-to-Order Automation | 3/3 | Complete (pending live verification) | 2026-05-14 |
| 3. Chrome Extension - Dual Distribution | 3/3 | Complete | 2026-05-19 |
| 4. Payment - Auto-Payment | 3/3 | Complete | 2026-05-19 |
