---
phase: 02-userscript-cart-to-order-automation
verified: 2026-05-14T00:00:00Z
status: human_needed
score: 6/6 roadmap success criteria verified; 20/20 plan truths verified
overrides_applied: 0
overrides: []
gaps: []
deferred: []
re_verification:
  previous_status: gaps_found
  previous_score: 13/19 must-haves verified; 4/6 roadmap SC
  gaps_closed:
    - "G-001: orchestrator.start() now called from countdown zero callback (main.ts line 251)"
    - "G-002: Rehydration block checks result and resumes FSM from checkpoint (main.ts lines 84-88)"
    - "G-003: Stop button click event listener wired to orchestrator.stop() (main.ts lines 266-272)"
    - "W-001: itemPrice selector added to selectors-v1.json cart page with 3 fallbacks"
    - "W-002: Panel title changed from 'Snipe Helper' to '抢购助手'"
    - "W-003: orchestrator variable now declared with let at main() scope (main.ts line 46)"
  gaps_remaining: []
  regressions: []
human_verification:
  - test: "Install .user.js in Tampermonkey, navigate to cart.taobao.com"
    expected: "Floating panel renders at bottom-right with glass-morphism styling, countdown display, and config form"
    why_human: "Requires Tampermonkey browser environment and actual Taobao page"
  - test: "Configure target SKU, quantity, and time; verify settings persist across page refreshes"
    expected: "Config values persist via GM_setValue after page reload"
    why_human: "Requires Tampermonkey GM_setValue/GM_getValue runtime"
  - test: "Verify countdown formats as HH:MM:SS.ms with correct color stages"
    expected: "Countdown displays millisecond precision; colors change at 60s and 10s thresholds"
    why_human: "Visual rendering check requires live browser display"
  - test: "Verify pre-flight dashboard at T-5min with 4 checks and 30s auto-refresh"
    expected: "Dashboard shows login, time sync, selector health, target product checks"
    why_human: "Requires actual Taobao page DOM and time sync server running"
  - test: "Verify drag and minimize functionality on live page"
    expected: "Panel drags with viewport clamping; minimizes to 48px circle and restores"
    why_human: "Mouse interaction testing requires real browser"
  - test: "Verify first-install onboarding guide renders and dismisses correctly"
    expected: "4-step guide with warning and dismiss button; not shown on subsequent visits"
    why_human: "Requires GM_setValue state persistence across page loads"
  - test: "Verify full checkout flow: configure target, place item in cart, wait for countdown zero"
    expected: "At countdown zero, checkbox auto-checked, checkout clicked, order submitted on confirm page, result displayed with sound"
    why_human: "End-to-end flow requires live Taobao session, actual cart items, and page navigation"
---

# Phase 2: Userscript - Cart-to-Order Automation Verification Report

**Phase Goal:** User can install the Tampermonkey script, configure a target purchase, and the tool automatically completes the cart-to-order flow at the precise target time

**Mode:** mvp
**Verified:** 2026-05-14
**Status:** human_needed
**Re-verification:** Yes -- after gap closure (all 6 gaps resolved)

## Gap Closure Summary

This re-verification confirms all 6 gaps from the initial 2026-05-13 verification have been resolved. The three blocking gaps (G-001, G-002, G-003) and three warnings (W-001, W-002, W-003) are all fixed in the codebase.

## Goal Achievement

### ROADMAP Success Criteria (Contract)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| SC-1 | User can install the .user.js script via Tampermonkey and the floating control panel appears on cart.taobao.com | VERIFIED | vite.config.ts has correct monkey metadata (name=抢购助手, match cart+buy URLs, all 6 grants, run-at document-start). panel.ts creates div#taobao-snipe-panel with fixed position bottom-right, z-index 2147483647, glass-morphism. main.ts appends panel to body. Build produces taobao-snipe.user.js (60,212 bytes) with valid metadata header. |
| SC-2 | User can configure target SKU, quantity, and purchase time (settings persist via GM_setValue) | VERIFIED | config-form.ts 3 inputs with validation. Auto-save via storage.set with 300ms debounce. gm-storage.ts implements IStorage via GM_getValue/GM_setValue. |
| SC-3 | Countdown displays with millisecond precision, synced to time server, re-syncs every second during final countdown | VERIFIED | countdown.ts formatCountdown HH:MM:SS.ms, rAF loop, start(targetTime, offset, onZero). time-sync-client.ts getPollingInterval returns 1000ms when remaining <= 60000. |
| SC-4 | At target time, script auto-selects correct cart item and completes checkout plus order submission without user interaction | **VERIFIED (was FAILED)** | main.ts line 46: `let orchestrator: OrchestratorAPI | null = null;` declared at scope. main.ts line 251: `orchestrator?.start(config)` in countdown zero callback. orchestrator.start() creates FSM, fires TIME_REACHED, dispatches state-driven DOM actions (scanCartItems -> checkTargetCheckbox -> randomizeClick checkout -> save checkpoint -> detect confirm page -> randomizeClick submit). orchestrator.ts is fully wired and callable. |
| SC-5 | Result notification clearly shows: order success, stock sold out, risk-control block, or network error | **VERIFIED (was FAILED)** | result-banner.ts maps 5 terminal FSM states to Chinese messages. sound.ts plays 800->1200Hz success / 600->300Hz failure via AudioContext. orchestrator showResult() triggers banner + sound + GM_notification. Result path is reachable now that orchestrator.start() is called. |
| SC-6 | Pre-flight validation (triggered at T-5min) checks login, selector health, time sync with visual warnings | VERIFIED | preflight.ts 4 checks (login/cookie, timeSync/precision, selectorHealth/validateSelectors, targetProduct/scanCartItems). Non-blocking per D-32. Auto-refresh 30s per D-33. compact/expanded toggle per D-34. Wired in main.ts T-5min block (lines 207-224). |

**Score:** 6/6 roadmap success criteria verified.

### PLAN Frontmatter Truths (Supplemental Detail)

| # | Truth | Source | Status | Key Evidence |
|---|-------|--------|--------|--------------|
| T-1 | Panel appears bottom-right on cart.taobao.com | 02-01 | VERIFIED | vite.config.ts match URLs, panel.ts createPanelDOM |
| T-2 | Configure SKU, quantity (1-99), datetime with ms precision | 02-01 | VERIFIED | config-form.ts 3 inputs + validate() |
| T-3 | Config persists via GM_setValue/GM_getValue | 02-01 | VERIFIED | gm-storage.ts + 300ms debounce auto-save |
| T-4 | Countdown HH:MM:SS.ms synced to time server | 02-01 | VERIFIED | countdown.ts formatCountdown + time-sync-client.ts |
| T-5 | Colors: white >1min, yellow <1min, red+pulse <10s | 02-01 | VERIFIED | styles.ts data-stage colors + getStage() |
| T-6 | Panel draggable, minimizable to 48px circle | 02-01 | VERIFIED | panel.ts mousedown/move/up drag + minimize toggle |
| T-7 | First install onboarding; subsequent restore state | 02-01 | VERIFIED | onboarding.ts + main.ts onboardingComplete flag (line 89) |
| T-8 | Auto-scans cart DOM, identifies target SKU | 02-02 | VERIFIED | cart-scraper.ts (scanCartItems, findTargetItem) |
| T-9 | At countdown zero, FSM fires and checkout executes | 02-02 | **VERIFIED (was FAILED)** | main.ts line 251: `orchestrator?.start(config)` in countdown zero callback |
| T-10 | Checkbox auto-checked, checkout auto-clicked with human-like behavior | 02-02 | **VERIFIED (was FAILED)** | orchestrator.ts handleSelectingCartItems -> checkTargetCheckbox; handleClickingCheckout -> randomizeClick |
| T-11 | After navigation to confirm page, order auto-submitted | 02-02 | **VERIFIED (was FAILED)** | Rehydration block main.ts lines 84-88; orchestrator handleConfirmingOrder -> randomizeClick submit |
| T-12 | Success: green result with orderId; failure: red with reason | 02-02 | VERIFIED | result-banner.ts STATE_MESSAGES + orchestrator showResult (reachable now) |
| T-13 | Success chime and failure tone via AudioContext per D-16 | 02-02 | VERIFIED | sound.ts 800->1200Hz success, 600->300Hz failure, respects muteSound |
| T-14 | Page navigation rehydration recovers FSM state | 02-02 | **VERIFIED (was FAILED)** | checkRehydration called line 43, result consumed lines 84-88: creates orchestrator and calls start() |
| T-15 | At T-5min, panel auto-expands with pre-flight dashboard | 02-03 | VERIFIED | main.ts lines 207-224: PRE_FLIGHT state + preflight.refresh() |
| T-16 | 4 checks: Login, Time Sync, Selector Health, Target Product | 02-03 | VERIFIED | preflight.ts: checkLogin, checkTimeSync, checkSelectorHealth, checkTargetProduct |
| T-17 | Pass: green checkmark; fail: red X with fix instruction | 02-03 | VERIFIED | preflight.ts colored SVGs + detail text for fix instructions |
| T-18 | Failed checks do NOT block - user can proceed per D-32 | 02-03 | VERIFIED | getOverallStatus() only fail when ALL 4 fail |
| T-19 | Checks refresh every 30 seconds from T-5min per D-33 | 02-03 | VERIFIED | startAutoRefresh(30000) via setInterval |
| T-20 | Cart and orderConfirm selectors populated with 3 fallbacks each | 02-03 | **VERIFIED (was WARNING)** | selectors-v1.json: cart 7 entries (now includes itemPrice), orderConfirm 4 entries, all >=3 fallbacks |

**Score:** 20/20 plan truths verified.

### Deferred Items

*No items deferred to later milestone phases.*

### Required Artifacts

| Artifact | Expected | Status | Lines | Details |
| -------- | -------- | ------ | ----- | ------- |
| packages/userscript/src/panel/panel.ts | Floating panel DOM with drag/minimize | VERIFIED | 284 | div#taobao-snipe-panel, header, status dot, countdown, preflight, config, stop button (停止抢购). Drag with 10px clamp. Minimize 48px. PanelAPI 9 methods (now includes getPreflightContainer). Title: 抢购助手. |
| packages/userscript/src/panel/panel-state.ts | 9-state machine | VERIFIED | 99 | All 9 PanelState, 13 PanelEvents, TRANSITIONS map. |
| packages/userscript/src/panel/config-form.ts | Config form + validation + auto-save | VERIFIED | 149 | 3 inputs, validate(), 300ms debounce, blur re-format. |
| packages/userscript/src/panel/countdown.ts | rAF countdown + color stages | VERIFIED | 85 | formatCountdown, getStage, createCountdown with rAF loop, start(targetTime, offset, onZero). |
| packages/userscript/src/time-sync-client.ts | Progressive polling time sync | VERIFIED | 91 | NTP-style t1/t2, adaptive 30s/10s/1s, degraded fallback. |
| packages/userscript/src/adapters/gm-storage.ts | IStorage via GM_setValue | VERIFIED | 19 | get/set/remove via GM_* APIs. |
| packages/userscript/src/adapters/gm-network.ts | INetwork via GM_xmlhttpRequest | VERIFIED | 49 | Promise wrapper, header parsing. |
| packages/userscript/src/adapters/gm-notification.ts | INotification via GM_notification | VERIFIED | 21 | notify with type-to-highlight mapping. |
| packages/userscript/src/cart-scraper.ts | Cart DOM scanning + SKU matching | VERIFIED | 173 | resolveSelector, scanCartItems, findTargetItem, checkTargetCheckbox. |
| packages/userscript/src/orchestrator.ts | FSM-to-DOM orchestration | **VERIFIED (was ORPHANED)** | 169 | createFSM, state-driven DOM, randomizeClick, checkpoint save/load. start() called from main.ts countdown zero callback (line 251). stop() resets FSM, clears checkpoint, stops sound. checkRehydration validates checkpoint age and returns config. |
| packages/userscript/src/result-banner.ts | Snipe result with Chinese messages | VERIFIED | 107 | Maps 5 FSM terminal states, createConfirmOverlay, createErrorBanner. Reachable now. |
| packages/userscript/src/sound.ts | AudioContext success/failure chimes | VERIFIED | 103 | Lazy AudioContext, 800->1200Hz success, 600->300Hz failure, muteSound. |
| packages/userscript/src/preflight.ts | 4-check pre-flight dashboard | VERIFIED | 314 | Login, timeSync, selectorHealth, targetProduct. Compact/expanded. Auto-refresh 30s. |
| packages/core/src/selectors/selectors-v1.json | Live DOM selectors | VERIFIED | 111 | Cart: 7 entries (checkoutButton, itemRow, itemCheckbox, itemSku, itemTitle, itemPrice, nextPageButton). OrderConfirm: 4 entries (submitOrder, addressConfirm, orderSummary, payButton). All >=3 fallbacks. |
| packages/userscript/src/main.ts | Entry point wiring | **VERIFIED (was PARTIAL)** | 281 | Full wiring: anti-detection, CSS, panel, rehydration block (lines 84-88), config, sync, countdown, pre-flight, orchestrator.start() in zero callback (line 251), stop button listener (lines 266-272). |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| main.ts | panel.ts | initPanel() | WIRED | panel = await initPanel(initialConfig, storage) |
| countdown.ts | time-sync-client.ts | TimeSyncState | WIRED | Offset updated via timeSync onStateChange |
| config-form.ts | gm-storage.ts | auto-save | WIRED | 300ms debounced storage.set(snipeConfig, config) |
| main.ts | orchestrator.ts | countdown zero callback | **WIRED (was NOT_WIRED)** | orchestrator = createOrch(config) at line 177; orchestrator?.start(config) at line 251 |
| orchestrator.ts | checkout-fsm.ts (core) | createFSM() | WIRED | createFSM({timeoutMs: 8000, maxRetries: 2}) |
| orchestrator.ts | cart-scraper.ts | scanCartItems + findTargetItem | WIRED | Called in handleSelectingCartItems |
| orchestrator.ts | anti-detect.ts (core) | randomizeClick | WIRED | randomizeClick(element, 5) on checkout/submit buttons |
| orchestrator.ts | result-banner.ts | createResultBanner | WIRED | createResultBanner(state, details) in showResult() |
| orchestrator.ts | sound.ts | playSuccessChime/playFailureTone | WIRED | sound.playSuccessChime() / sound.playFailureTone() |
| orchestrator.ts | gm-storage.ts | fsmCheckpoint save/load | WIRED | storage.set("fsmCheckpoint", checkpoint) |
| preflight.ts | selectors.ts (core) | validateSelectors | WIRED | validateSelectors(config) in checkSelectorHealth |
| preflight.ts | time-sync-client.ts | getLastSyncState | WIRED | timeSyncClient.getLastSyncState() |
| preflight.ts | cart-scraper.ts | scanCartItems + findTargetItem | WIRED | scanCartItems(config), findTargetItem(items, sku) |
| main.ts | preflight.ts | T-5min createPreflight | WIRED | createPreflight() initialized; refresh() at T-5min |
| selectors-v1.json | cart/page DOM | resolveSelector (core) | WIRED | 7 cart + 4 orderConfirm entries with 3 fallbacks each |
| main.ts | checkRehydration | checkRehydration(storage) | **WIRED (was NOT_WIRED)** | Line 43: result stored; lines 84-88: checked and consumed, creates orchestrator and starts FSM |
| main.ts | stop button | orchestrator.stop() | **WIRED (was NOT_WIRED)** | Lines 266-272: click event on data-stop-btn, calls orchestrator?.stop(); orchestrator = null |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| panel.ts | countdown text | createCountdown rAF loop -> formatCountdown(remainingMs) | computeLocalOffset from time-sync-client.ts (fetches server time) | FLOWING |
| config-form.ts | snipeConfig | storage.get("snipeConfig") -> GM_setValue/GM_getValue | Persisted via Tampermonkey GM storage | FLOWING |
| time-sync-client.ts | localOffset | fetch /api/time -> computeLocalOffset(serverTime, t1) | Real HTTP request to time server; degraded fallback | FLOWING |
| orchestrator.ts | FSM state | createFSM transitions via event dispatch + orchestrator.start() from countdown zero callback | FSM transitions exist AND entry point (orchestrator.start()) is now called | **FLOWING (was DISCONNECTED)** |
| preflight.ts | check results | document.cookie, getLastSyncState, validateSelectors, scanCartItems | All 4 checks query real data sources | FLOWING |
| result-banner.ts | result message | STATE_MESSAGES[fsmState] + details.orderId, triggered by orchestrator.showResult() | Message map correct; input now arrives via orchestrator.start() -> dispatchState() -> handleTerminalState() | **FLOWING (was HOLLOW)** |
| cart-scraper.ts | cart items | scanCartItems -> resolveSelector(selectors, document) | resolveSelector queries real DOM; selectors-v1.json has 7 entries with 3 fallback chains (including itemPrice) | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| selectors-v1.json has required entries | Static file check | 7 cart + 4 orderConfirm entries, all >=3 fallbacks | PASS |
| selectors-v1.json includes itemPrice | grep itemPrice | 3 fallbacks: [data-spm*="price"], [class*="price"], [class*="J_Price"] | PASS |
| Build produces valid .user.js | ls dist/taobao-snipe.user.js | 60,212 bytes, valid metadata header (name=抢购助手, 6 grants, cart+buy matches) | PASS |
| Panel title is Chinese | grep "抢购助手" panel.ts | panel.ts line 52: `titleEl.textContent = "抢购助手"` | PASS |
| orchestrator variable declared with let | grep "let orchestrator" main.ts | main.ts line 46: `let orchestrator: OrchestratorAPI \| null = null` | PASS |
| No TBD/FIXME/XXX in source | grep across src/ | Zero matches | PASS |

*Most behavioral spot-checks require Tampermonkey browser environment. Limited to static file verification.*

### Probe Execution

*No probe scripts declared in PLAN/SUMMARY. No scripts/*/tests/probe-*.sh found. Skipped.*

### Requirements Coverage

| Req ID | Source Plan(s) | Description | Status | Evidence |
| ------ | -------------- | ----------- | ------ | -------- |
| CART-01 | 02-01 | User can configure SKU, quantity, purchase time in panel | SATISFIED | config-form.ts + types.ts SnipeConfig + gm-storage.ts |
| CART-02 | 02-02 | Script auto-identifies and checks target item in cart | SATISFIED | cart-scraper.ts (scanCartItems, findTargetItem, checkTargetCheckbox) |
| CART-03 | 02-02 | Script auto-triggers checkout at precise time | **SATISFIED (was BLOCKED)** | orchestrator.start(config) now called at countdown zero (main.ts line 251) |
| CART-04 | 02-02 | Script auto-submits order on confirm page | **SATISFIED (was BLOCKED)** | Rehydration block (main.ts lines 84-88) + orchestrator handleConfirmingOrder |
| CART-05 | 02-02 | Script displays result feedback | **SATISFIED (was BLOCKED)** | result-banner.ts + sound.ts reachable via orchestrator.showResult() |
| CART-06 | 02-01 | Floating panel with ms countdown, status, config | SATISFIED | panel.ts + countdown.ts + config-form.ts + styles.ts |
| TIME-03 | 02-01 | Client re-syncs every second during final countdown | SATISFIED | time-sync-client.ts getPollingInterval returns 1000ms when <=60000 |
| SAFE-04 | 02-03 | Pre-flight dashboard: login, selectors, sync, product | SATISFIED | preflight.ts 4 checks, non-blocking, 30s refresh, wired in main.ts |
| EXT-01 | 02-01 | Tampermonkey .user.js for one-click install | SATISFIED | vite.config.ts with vite-plugin-monkey: correct metadata, grants, matches |

**Orphaned requirements:** None. All 9 Phase 2 requirement IDs declared across PLANs are accounted for.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| packages/userscript/src/main.ts | 122 | `createOrch(config: SnipeConfig)` accepts config parameter but ignores it (only passes deps to createOrchestrator, config is separately passed to start()) | INFO | Unused parameter; no functional impact since config is correctly passed to orchestrator.start() |

*No TBD, FIXME, XXX, TODO, HACK, or PLACEHOLDER markers in production source files. No stub patterns (empty returns flowing to user-visible output). The `return null` cases in checkRehydration and findTargetItem are legitimate sentinel values for no-match conditions, not stubs.*

### Gaps Summary

**All gaps from initial verification (2026-05-13) have been resolved:**

- **G-001 (BLOCKER) -- Orchestrator Never Started:** FIXED. `let orchestrator: OrchestratorAPI | null = null;` declared at main() scope (line 46). `orchestrator?.start(config)` called in countdown zero callback (line 251). The orchestrator.start() method fires TIME_REACHED transitions and dispatches state-driven DOM actions.

- **G-002 (BLOCKER) -- Rehydration Result Discarded:** FIXED. checkRehydration result at line 43 now consumed by rehydration block at lines 84-88. If checkpoint is valid, creates orchestrator with saved config and calls orchestrator.start() to resume FSM from the checkpoint state.

- **G-003 (BLOCKER) -- Stop Button Never Wired:** FIXED. Click event listener at lines 266-272 queries `[data-stop-btn]`, calls `orchestrator?.stop()` which resets FSM, clears checkpoint, stops sound, removes overlays, and sets panel to CONFIGURING.

- **W-001 -- selectors-v1.json missing itemPrice:** FIXED. itemPrice entry added to cart page with 3 fallbacks: `[data-spm*="price"]`, `[class*="price"]:not([class*="total"])`, `[class*="J_Price"]`.

- **W-002 -- Panel title "Snipe Helper" vs spec "抢购助手":** FIXED. panel.ts line 52: `titleEl.textContent = "抢购助手"`.

- **W-003 -- Undeclared orchestrator variable:** FIXED. main.ts line 46: `let orchestrator: OrchestratorAPI | null = null;` (properly declared with let at scope).

### Minor Observations (Non-blocking)

- **main.ts line 122:** `createOrch` function accepts `config: SnipeConfig` parameter but does not use it. The config is passed separately to `orchestrator.start(config)`. This is a code clarity issue only -- no functional impact.
- **orchestrator.ts lines 137-138:** `fsm.transition("TIME_REACHED")` is called twice in start(). This is intentional: IDLE -> WAITING_FOR_TIME -> SELECTING_CART_ITEMS, bypassing the wait state since countdown already reached zero.

### Human Verification Required

All automated checks pass. The following require a live Tampermonkey + Taobao environment:

| # | Test | Expected | Why Human |
|---|------|----------|-----------|
| 1 | Install .user.js in Tampermonkey, navigate to cart.taobao.com | Panel appears bottom-right, glass-morphism, countdown shown | Requires Tampermonkey + actual Taobao page |
| 2 | Configure SKU, quantity, future time; verify persistence | Settings survive page refresh via GM_setValue | Requires Tampermonkey GM_* runtime |
| 3 | Verify countdown format and color stages | HH:MM:SS.ms; white >60s, yellow 10-60s, red+pulse <10s | Visual rendering requires live display |
| 4 | Verify panel drag and minimize | Draggable with edge clamping; minimizes to 48px circle | Mouse interaction needs browser |
| 5 | Verify first-install onboarding | 4-step guide on first visit, dismiss to config, not shown again | Requires GM_setValue state persistence |
| 6 | Verify pre-flight dashboard at T-5min | 4 checks with status icons; compact/expanded toggle; 30s refresh | Requires Taobao DOM + time sync server |
| 7 | Verify full checkout flow end-to-end | At countdown zero, checkbox checked, checkout clicked, order submitted, result displayed with sound | Requires live Taobao session, actual cart items, page navigation |

---

*Verified: 2026-05-14*
*Verifier: Claude (gsd-verifier)*
*Verification methodology: Goal-backward re-verification -- all 6 previously identified gaps checked against codebase at all 4 levels (existence, substance, wiring, data flow). All anti-patterns rescanned. Build output verified.*
