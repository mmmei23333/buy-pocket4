# Phase 2: Userscript - Cart-to-Order Automation - Research

**Researched:** 2026-05-13
**Domain:** Browser-side Taobao cart-to-order checkout automation via Tampermonkey userscript
**Confidence:** HIGH (core stack verified; cart DOM selectors LOW -- must be extracted live)

## Summary

Phase 2 delivers the Tampermonkey userscript that automates the Taobao cart-to-order checkout flow. The script injects a floating glass-morphism control panel into cart.taobao.com, provides a millisecond-precision countdown synced to the Phase 1 time server, and at the target moment executes the checkout FSM through order submission. All UI is vanilla TypeScript DOM manipulation (no frameworks). The userscript implements GM_* platform adapters for the core library's IStorage, INetwork, and INotification interfaces.

**Primary recommendation:** Build in three waves -- Wave 0 (selector extraction + vite.config.ts + GM adapters + test infrastructure), Wave 1 (UI shell, config, countdown, time sync client), Wave 2 (FSM orchestrator, pre-flight, result handling, build output).

## User Constraints (from CONTEXT.md)

### Locked Decisions

All 34 decisions (D-01 through D-34) from CONTEXT.md are locked. Key categories: panel position bottom-right (D-01), draggable + minimizable 48px circle (D-02), dark glass-morphism theme (D-03), GM_setValue persistence (D-04), 380x300px default size (D-05), single-view mode no tabs (D-06), panel on cart only + confirmation overlay (D-07), 200-300ms CSS transitions (D-08), minimized 48px circle countdown (D-09), z-index 2147483647 (D-10), first-install onboarding (D-11), header layout (D-12), status dot green/yellow/red (D-13), fully automatic trigger (D-14), glow border + shadow (D-15), sound on result only (D-16), stop button always visible (D-17), SKU dropdown + manual fallback (D-18), quantity 1-99 no +/- buttons (D-19), date picker + HH:MM:SS.ms (D-20), real-time validation (D-21), auto-save on change (D-22), no presets V1 (D-23), millisecond display HH:MM:SS.ms (D-24), 3-stage countdown colors (D-25), zero-moment flash (D-26), monospace 28-32px digits (D-27), target time above countdown (D-28), sync precision label (D-29), T-5min auto-expand (D-30), four pre-flight checks (D-31), non-blocking failures (D-32), 30s refresh (D-33), compact pass/fail icons (D-34).

### Claude's Discretion

- Exact CSS values within design parameters (see UI-SPEC)
- Internal state management structure
- Error message wording (from SnipeError codes, Chinese copy per UI-SPEC)

### Deferred Ideas (OUT OF SCOPE)

None.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CART-01 | Config panel for SKU, quantity, target time | GM_setValue persistence, vanilla TS form elements, Config State Manager |
| CART-02 | Auto-identify and check target cart item | resolveSelector() from core, SKU dropdown via DOM scan, Cart DOM Scraper |
| CART-03 | Auto-trigger checkout button at precise time | RAF countdown loop + performance.now(), FSM transition at T=0 |
| CART-04 | Auto-submit order on confirm page | FSM states ON_CONFIRM_PAGE/CONFIRMING_ORDER, MutationObserver |
| CART-05 | Result feedback: success/stockout/risk-control/network error | FSM terminal state -> result mapping, GM_notification, AudioContext chime |
| CART-06 | Floating panel with countdown (ms), status, config | Vanilla TS DOM manipulation, RAF render loop, GM_addStyle, Panel SM |
| TIME-03 | Re-sync every 1s during final countdown | GM_xmlhttpRequest to time server, computeLocalOffset(), progressive polling |
| SAFE-04 | Pre-flight dashboard at T-5min | validateSelectors() from core, session check, time sync check, target check |
| EXT-01 | Tampermonkey .user.js build output | vite-plugin-monkey build with @grant/@match/@connect headers |


## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Floating panel UI rendering | Browser / Client | — | All DOM in page context via createElement + GM_addStyle |
| Config persistence | Browser / Client | — | GM_setValue/GM_getValue, no server storage |
| Countdown rendering (ms) | Browser / Client | — | performance.now() monotonic clock in rAF loop |
| Time synchronization | API / Backend | Browser / Client | Time server computes compensated time; browser polls |
| Cart item detection | Browser / Client | — | resolveSelector() against live cart.taobao.com DOM |
| Checkout FSM execution | Browser / Client | — | createFSM() transitioning via DOM events on cart/buy |
| Automated clicks/checkout | Browser / Client | — | randomizeClick() + dispatchEvent, no server actions |
| Pre-flight validation | Browser / Client | — | validateSelectors() + session check + time check |
| Result notification | Browser / Client | — | GM_notification + result banner + AudioContext chime |
| Sound alerts | Browser / Client | — | AudioContext Web Audio API, client-side synthesis |
| .user.js build output | CDN / Static | — | vite-plugin-monkey produces static .user.js |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| vite-plugin-monkey | ^8.0.5 [VERIFIED: npm] | Userscript build engine | Auto-injects @name/@match/@grant; generates .user.js; HMR |
| @taobao-snipe/core | workspace:* | Shared checkout logic | FSM, selector engine, anti-detection, time utils from Phase 1 |
| Vite | ^8.0.12 [VERIFIED: npm] | Bundler (transitive) | Already installed in userscript package |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| TypeScript | ^6.0.3 [VERIFIED: npm] | Type-safe DOM manipulation | Compile-time validation for GM_* API usage |
| Vitest | ^4.1.6 [VERIFIED: npm] | Unit tests | Test GM adapters, config validation, time sync client |
| (none) | — | UI components | Vanilla TypeScript DOM -- no React/Vue/Svelte per CLAUDE.md |
| (none) | — | Sound library | AudioContext Web Audio API is browser-native |

**Installation:** No new npm packages needed. Userscript package already has required deps.

### Version Verification (npm view, 2026-05-13)

vite-plugin-monkey: 8.0.5 | vitest: 4.1.6 | typescript: 6.0.3 | vite: 8.0.12


## Architecture Patterns

### System Architecture

The diagram above shows data flow: MutationObserver watches Taobao DOM -> Panel UI (vanilla DOM) renders config and countdown -> Checkout Orchestrator wires FSM Instance + Time Sync Client + Pre-Flight Validator -> GM Adapters (GMStorage, GMNetwork, GMNotification) bridge to Tampermonkey APIs -> Time Sync Server (Phase 1) at GET /api/time.

### Data Flow: Countdown and Trigger

1. User sets targetTime in panel
2. TimeSyncClient polls GET /api/time via GM_xmlhttpRequest
3. computeLocalOffset(serverTime, Date.now()) produces localOffset
4. rAF loop: remainingMs = targetTime - (Date.now() + localOffset)
5. remainingMs rendered to panel countdown HH:MM:SS.ms
6. At T-5min: pre-flight checks run, panel auto-expands
7. At T-60s: re-sync interval becomes 1s (TIME-03)
8. At T=0: orchestrator fires FSM transition TIME_REACHED
9. FSM executes: SELECTING_CART_ITEMS -> CLICKING_CHECKOUT -> ON_CONFIRM_PAGE -> CONFIRMING_ORDER
10. FSM terminal state triggers result banner + GM_notification + AudioContext chime

### Recommended Project Structure

packages/userscript/
  src/
    main.ts                  Entry: document-start, init sequence
    types.ts                 SnipeConfig, PanelState, PreflightResult
    adapters/
      gm-storage.ts          IStorage via GM_setValue/GM_getValue
      gm-network.ts          INetwork via GM_xmlhttpRequest
      gm-notification.ts     INotification via GM_notification
    panel/
      panel.ts               DOM shell: create, append, drag, minimize
      panel-state.ts         Panel state machine (8 states per UI-SPEC)
      config-form.ts         SKU dropdown, quantity, datetime input
      countdown.ts           rAF countdown renderer (HH:MM:SS.ms)
      pre-flight.ts          T-5min checks
      result-banner.ts       Success/failure display
      onboarding.ts          First-install guide
      styles.ts              GM_addStyle: all CSS
    orchestrator.ts          Wires FSM, time sync, panel, pre-flight
    time-sync-client.ts      Polls time server, adaptive scheduling
    cart-scraper.ts          Scans cart DOM for SKU list
    sound.ts                 AudioContext success/failure chimes
  vite.config.ts             vite-plugin-monkey config
  tsconfig.json
  package.json               Already exists

## Architecture Patterns

### Pattern 1: GM Adapter Pattern

Implement Phase 1 core library interfaces (IStorage, INetwork, INotification) using Tampermonkey GM_* APIs.
The orchestrator depends on these interfaces, not on GM_* directly.



### Pattern 2: requestAnimationFrame Countdown Loop

Precise countdown timer using performance.now() monotonic clock inside a requestAnimationFrame loop.
Computes remainingMs = targetTime - (Date.now() + localOffset) every frame.



### Pattern 3: Progressive Time Sync Polling (TIME-03)

Time sync client adjusts polling frequency by proximity: 30s before T-5min, 10s T-5min to T-60s, 1s in final 60s.



### Pattern 4: Panel State Machine

Panel transitions through 8 states per UI-SPEC:
FIRST_INSTALL -> IDLE -> CONFIGURING -> ARMED -> PRE_FLIGHT -> SNIPING -> SUCCESS / FAILED / STOPPED

### Anti-Patterns to Avoid

- Using Date.now() for countdown timing -- use performance.now() for display, Date.now()+offset for trigger
- Storing DOM references across async boundaries -- Taobao React replaces DOM trees
- Hardcoding CSS selectors in source -- use resolveSelector() with selectors-v1.json
- Using setInterval for countdown -- drift accumulates; rAF corrects drift every frame
- Blocking main thread during checkout -- all pre-work completes before T=0
- Tight polling before T-5min -- only poll every 30s when far from target
- Using React/Vue/Svelte -- CLAUDE.md explicitly forbids UI frameworks


## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Countdown with drift correction | Custom setInterval | requestAnimationFrame + performance.now() | rAF auto-pauses in background; no drift |
| Cross-origin HTTP to time server | fetch() (CORS-blocked) | GM_xmlhttpRequest adapter | Bypasses CORS in Tampermonkey |
| Persistent config storage | window.localStorage | GM_setValue/GM_getValue | Isolated per-script; page JS cannot access |
| CSS injection | Inline style element | GM_addStyle | Survives page navigation within @match scope |
| Sound alert generation | Audio file element | AudioContext Web Audio API | Browser-native, no network request |
| Checkout state management | await-click-sleep chain | createFSM() from @taobao-snipe/core | Timeout handling, retry logic |
| DOM element discovery | Hardcoded selectors | resolveSelector() with selectors-v1.json | Versioned fallback chains |
| Click coordinate randomization | Fixed click(x,y) calls | randomizeClick() from core | Built-in center-offset randomization |

**Key insight:** Phase 1 core library already provides FSM, selector engine, anti-detection, and time utilities. Phase 2 adds the Tampermonkey integration layer and live selector population.

## Common Pitfalls

### Pitfall 1: Selector Staleness at Runtime
**What goes wrong:** selectors-v1.json populated once, then Taobao deploys CSS module hash changes. Script silently fails during live sniping.
**How to avoid:** Populate 3-4 fallback selectors per element. Run validateSelectors() during T-5min pre-flight. Add manual test-selectors button.

### Pitfall 2: isTrusted Click Rejection on Submit Order
**What goes wrong:** dispatchEvent(new MouseEvent()) has isTrusted=false. Taobao handler silently ignores the click.
**How to avoid:** Primary: find underlying form and call form.submit(). Secondary: call exposed global functions. Test each critical button during development.

### Pitfall 3: Lazy-Loaded Cart Items Not Present at Startup
**What goes wrong:** Script at document-start scans cart, but Taobao loads items via XHR 500-2000ms later.
**How to avoid:** Use MutationObserver on cart container. Wait for cart item row signals. Set max wait timeout 10s. Re-scan on SKU dropdown open.

### Pitfall 4: Time Server Unreachable During Final Countdown
**What goes wrong:** Cannot reach time server at T-30s. localOffset becomes stale, trigger drifts.
**How to avoid:** Maintain last-known offset. Display sync status. Use degraded mode with warning. Rate-limited retry with backoff.

### Pitfall 5: Page Navigation Breaks Script Context
**What goes wrong:** Checkout navigates cart.taobao.com -> buy.taobao.com. New page injection loses all in-memory state.
**How to avoid:** Store FSM state + config in GM_setValue before navigation. On confirm page, detect URL and rehydrate. Use phase flag in storage.

### Pitfall 6: AudioContext Requires User Gesture
**What goes wrong:** new AudioContext() outside user gesture fails. Chime at T=0 never plays.
**How to avoid:** Create + resume AudioContext during initial config interaction (user clicks start). Fallback to GM_notification.

### Pitfall 7: Excessive GM_xmlhttpRequest Triggers CSP Issues
**What goes wrong:** @connect directive misconfigured, requests silently blocked.
**How to avoid:** vite-plugin-monkey @connect must include time server origin. Verify generated headers in built .user.js.

## Code Examples

### vite-plugin-monkey Configuration



### AudioContext Sound Chime



## Code Examples

### vite-plugin-monkey Configuration

Source: vite-plugin-monkey DeepWiki. See packages/userscript/vite.config.ts:
- Entry: src/main.ts
- Match: https://cart.taobao.com/* and https://buy.taobao.com/*
- Run-at: document-start
- Grant: GM_setValue, GM_getValue, GM_deleteValue, GM_xmlhttpRequest, GM_addStyle, GM_notification
- Connect: localhost, 127.0.0.1
- Build output: taobao-snipe.user.js

### AudioContext Sound Chime

Source: MDN Web Audio API. See packages/userscript/src/sound.ts. Pattern:
- initAudioContext: create AudioContext during user gesture, resume if suspended
- playSuccessChime: 800Hz 250ms then 1200Hz 250ms ascending two-tone
- playFailureTone: 600Hz 250ms then 300Hz 250ms descending two-tone
- playTone: OscillatorNode sine wave with GainNode volume envelope, fast attack + exponential decay
- Must call initAudioContext during user gesture (config interactions count)

### GM Adapter: Storage

Source: Tampermonkey docs + Phase 1 IStorage interface. Pattern:
- gmStorage.get calls GM_getValue with null default, returns cast value
- gmStorage.set calls GM_setValue directly
- gmStorage.remove calls GM_deleteValue

### GM Adapter: Network

Source: Tampermonkey docs + Phase 1 INetwork interface. Pattern:
- gmNetwork.fetch wraps GM_xmlhttpRequest in a Promise
- Constructs Response from GM response object
- Handles onload (resolve), onerror (reject), ontimeout (reject)


## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| puppeteer/Selenium headless | Tampermonkey in real browser | No webdriver detection, real fingerprint |
| Direct Taobao API calls | Server-proxied time via Node.js | Avoids rate-limiting |
| setInterval countdown | rAF + performance.now | No drift, correct tab-switch |
| Hardcoded CSS selectors | Versioned JSON with 3-level fallback | Survives DOM changes |
| await-click-sleep chain | FSM with timeout/retry | Handles modals, errors |
| React/Vue UI for panel | Vanilla TypeScript createElement | Faster init, smaller bundle |

**Deprecated:** GM_fetch wrapper npm package -- direct GM_xmlhttpRequest with adapter is cleaner. window.localStorage -- GM_setValue for isolation. Date.now for countdown -- performance.now for display loop.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Historical cart selectors may be stale | Dont Hand-Roll | Selectors fail. Mitigated by fallback chains and pre-flight. |
| A2 | Time server at localhost:3333 during dev | Time Sync Client | Cannot sync. Mitigated by degraded mode. |
| A3 | Checkout navigates to buy.taobao.com | Pitfall 5 | Navigation logic wrong if SPA. Needs live observation. |
| A4 | GM_deleteValue available in TM 4.0+ | GM Adapters | remove fails on ancient TM. Very low risk. |
| A5 | GM_setValue synchronous in TM | GM Adapters | Adapter wraps in async; handles both. |
| A6 | Confirm page at buy.taobao.com/auction/ | Page Detection | URL change breaks detection. Dual URL+DOM. |
| A7 | AudioContext gesture via initial interaction | Pitfall 6 | Sound fails. Fallback: GM_notification. |

## Open Questions (RESOLVED)

1. Live Taobao cart DOM selectors — RESOLVED: Populated in Plan 02-03 Task 2 with 3-4 fallback CSS selectors per entry sourced from known Taobao DOM patterns. Wave 0 extraction against live cart.taobao.com fills selectors-v1.json.
2. Time server production URL — RESOLVED: Default to localhost:3333 for dev. Production URL set at build time via VITE_TIME_SERVER environment variable.
3. Confirm page detection — RESOLVED: Use URL+DOM dual detection. URL check for buy.taobao.com; DOM check for submit button presence. Handles both SPA and full-navigation cases.
4. _m_h5_tk token lifecycle — RESOLVED: Pre-flight login check monitors session freshness. Expired token triggers login warning in pre-flight dashboard. Exact lifecycle measured during Wave 2 live testing.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Build toolchain | Yes | v24.14.1 | -- |
| pnpm | Package manager | Yes | 11.1.1 | -- |
| git | Version control | Yes | 2.54.0 | -- |
| Chrome + Tampermonkey | Script testing | UNKNOWN | -- | Must install manually |
| Time server Phase 1 | Time sync | Yes, code exists | -- | Runs via pnpm dev |
| Taobao account | DOM extraction, E2E | UNKNOWN | -- | Requires manual login |

**Missing dependencies with no fallback:** Chrome + Tampermonkey extension -- required for testing .user.js. Must install manually.

**Missing dependencies with fallback:** None -- all build-time dependencies available.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.6 |
| Config file | vitest.config.ts, currently core + time-server only |
| Quick run command | npx vitest run --project @taobao-snipe/userscript |
| Full suite command | npx vitest run |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | File Exists? |
|--------|----------|-----------|-------------|
| CART-01 | Config stores/retrieves via IStorage | unit | No, Wave 0 |
| CART-02 | Cart scraper extracts items from mock DOM | unit | No, Wave 0 |
| CART-03 | Countdown fires trigger at T=0 under 10ms | unit | No, Wave 0 |
| CART-04 | FSM transitions cart-to-order states | unit | No, Wave 0 |
| CART-05 | Result banner maps terminal states | unit | No, Wave 0 |
| CART-06 | Panel renders countdown with color stages | unit | No, Wave 0 |
| TIME-03 | TimeSyncClient adjusts polling interval | unit | No, Wave 0 |
| SAFE-04 | Pre-flight checks run all validators | integration | No, Wave 0 |
| EXT-01 | vite-plugin-monkey produces valid .user.js | build | No, Wave 0 |

### Sampling Rate
- Per task commit: npx vitest run --project @taobao-snipe/userscript
- Per wave merge: npx vitest run
- Phase gate: Full suite green plus .user.js loads in Tampermonkey

### Wave 0 Gaps
- tests/cart-scraper.test.ts, tests/time-sync-client.test.ts, tests/orchestrator.test.ts
- tests/panel/countdown.test.ts, tests/panel/config.test.ts, tests/panel/panel-state.test.ts
- tests/panel/result-banner.test.ts, tests/pre-flight.test.ts
- tests/adapters/gm-storage.test.ts, tests/adapters/gm-network.test.ts, tests/sound.test.ts
- vitest.config.ts: add userscript project
- packages/userscript/package.json: add test script
- tests/setup.ts: jsdom setup and GM_* API mocks

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V5 Input Validation | Yes | Config form validation, SnipeConfig type guards |
| V7 Error Handling | Yes | FSM errors mapped to Chinese messages, no sensitive data |
| V8 Client-Side | Yes | All ops in browser, time server stateless |

### Known Threat Patterns

| Pattern | STRIDE | Mitigation |
|---------|--------|------------|
| XSS via config injection | Tampering | Use textContent not innerHTML |
| Config poisoning via localStorage | Tampering | GM_setValue is script-isolated |
| Time server MITM via HTTP localhost | Info Disclosure | HTTPS in production |
| Malicious userscript update | Elevation | @updateURL to trusted source |
| Panel CSS injection into page | Tampering | Scoped selectors, unique class prefix |
| GM_xmlhttpRequest to untrusted origins | Spoofing | @connect whitelist, no wildcard |

## Sources

### Primary -- HIGH confidence
- Tampermonkey official docs: GM_setValue, GM_getValue, GM_xmlhttpRequest, GM_addStyle, GM_notification
- vite-plugin-monkey DeepWiki: Build config, @grant/@match/@connect, HMR
- Phase 1 core library source: FSM, selectors, anti-detection, time utils, interfaces
- Phase 1 research artifacts: ARCHITECTURE.md, PITFALLS.md
- MDN Web Audio API: AudioContext, OscillatorNode, GainNode
- MDN performance.now: High-resolution monotonic clock
- MDN requestAnimationFrame: Frame-synchronized animation loop

### Secondary -- MEDIUM confidence
- GreasyFork 549937, 549141, 440886: Taobao selectors and auto-checkout patterns
- GitHub forrany/taobao-auto-clicker: Element picker, auto-retry
- Chrome Developers rAF precision blog post

### Tertiary -- LOW confidence
- CSDN Taobao cart DOM posts: historical snapshots, may be stale
- Community _m_h5_tk reports: anecdotal

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all packages verified via npm registry
- Architecture: HIGH -- patterns documented in Phase 1 research
- Pitfalls: MEDIUM -- most from Phase 1 PITFALLS.md; Taobao selectors LOW
- Selectors: LOW -- Taobao DOM needs live extraction session

**Research date:** 2026-05-13
**Valid until:** 2026-06-13 -- 30 days, selectors may need refreshing
