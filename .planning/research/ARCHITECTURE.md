# Architecture Research

**Domain:** E-commerce auto-purchase browser extension (Taobao sniping)
**Researched:** 2026-05-12
**Confidence:** HIGH

## Standard Architecture

### System Overview

The system has three deployable units and one shared core.

**Browser Layer - Two Distribution Forms, One Core Logic:**
- Chrome Extension (Manifest V3): Service Worker coordinates, Content Script manipulates DOM, Popup provides UI
- Tampermonkey Userscript: Single .user.js file runs in page context, all logic in one scope
- Shared Core: Time math, FSM, selectors, anti-detection, dependency-injected adapters

**Server Layer:** Node.js time sync server polls Taobao timestamp API + NTP, applies latency compensation, serves via GET /api/time

**External Layer:** api.m.taobao.com (getTimestamp), ntp.aliyun.com (NTP port 123), Taobao pages (cart/buy), Alipay cashier

### Component Responsibilities

| Component | Responsibility | Implementation |
|-----------|----------------|----------------|
| Shared Core Library | Time offset math, DOM selector engine, checkout FSM, anti-detection utils, payment flow logic | Single npm package, imported by both targets |
| Tampermonkey Userscript | Full-featured sniping for technical users. Runs in page context, uses GM_* APIs | vite-plugin-monkey build, single .user.js |
| Chrome Extension (MV3) | Packaged version for non-technical users. Background + content + popup | @crxjs/vite-plugin, .zip distribution |
| Time Sync Server | Polls Taobao timestamp API + NTP, applies latency compensation | Express/Fastify, stateless, single-process |
| Popup UI (Extension) | Config panel: target time, SKU selection, start/stop | HTML + Preact, no direct chrome.* API calls |
| Injected Panel (Userscript) | Same functionality as popup but floating div in page DOM | Rendered by userscript in page context |

## Recommended Project Structure



### Structure Rationale

- **packages/core/**: Zero platform dependencies. Receives storage and network as injected adapters (dependency inversion). Testable in Node.js without browser APIs.
- **packages/userscript/**: Single-file output via vite-plugin-monkey. All logic in page context. GM_* APIs isolated behind core adapter interfaces.
- **packages/extension/**: Manifest V3 with proper separation. Background for coordination, content script for DOM, popup for UI. chrome.* APIs behind same adapter interfaces.
- **packages/time-server/**: Independent deployable. No shared code with browser-side. Stateless design for free-tier hosting.
- **Monorepo via pnpm workspaces**: Shared core is a workspace dependency, not published to npm.

## Recommended Project Structure

    taobao-snipe/
    ├── packages/
    │   ├── core/                    # Shared logic (npm package)
    │   │   ├── src/
    │   │   │   ├── time.ts          # Time offset computation
    │   │   │   ├── selectors.ts     # Taobao page element selectors (versioned)
    │   │   │   ├── checkout-fsm.ts  # Checkout state machine
    │   │   │   ├── payment.ts       # Payment flow automaton
    │   │   │   ├── anti-detect.ts   # Anti-detection utilities
    │   │   │   ├── dom-utils.ts     # MutationObserver helpers, safe click
    │   │   │   └── storage.ts       # Abstract storage interface
    │   │   └── package.json
    │   │
    │   ├── userscript/              # Tampermonkey build target
    │   │   ├── src/
    │   │   │   ├── main.ts          # Entry: injects panel, wires timer
    │   │   │   ├── panel.tsx        # Floating control panel UI (Preact)
    │   │   │   ├── gm-storage.ts    # GM_setValue / GM_getValue adapter
    │   │   │   └── gm-network.ts    # GM_xmlhttpRequest adapter
    │   │   ├── vite.config.ts       # vite-plugin-monkey config
    │   │   └── package.json
    │   │
    │   ├── extension/               # Chrome Extension build target
    │   │   ├── src/
    │   │   │   ├── background/
    │   │   │   │   └── index.ts     # Service worker: alarms, storage, coordinator
    │   │   │   ├── content/
    │   │   │   │   └── index.ts     # Content script: DOM bridge only
    │   │   │   ├── popup/
    │   │   │   │   ├── index.html
    │   │   │   │   └── main.tsx     # Popup UI (Preact, same as panel)
    │   │   │   ├── chrome-storage.ts # chrome.storage.local adapter
    │   │   │   └── chrome-network.ts # fetch adapter
    │   │   ├── manifest.json        # Manifest V3
    │   │   ├── vite.config.ts       # @crxjs/vite-plugin config
    │   │   └── package.json
    │   │
    │   └── time-server/             # Node.js time sync backend
    │       ├── src/
    │       │   ├── index.ts         # Express/Fastify HTTP server
    │       │   ├── taobao-time.ts   # Poll api.m.taobao.com
    │       │   ├── ntp-sync.ts      # NTP client (ntpsync or sntp)
    │       │   ├── compensator.ts   # Latency compensation algorithm
    │       │   └── cache.ts         # In-memory result cache (1s TTL)
    │       ├── package.json
    │       └── tsconfig.json
    │
    ├── pnpm-workspace.yaml
    └── package.json                 # Root: scripts to build all targets

### Structure Rationale

- **packages/core/**: Zero platform dependencies. Receives storage and network as injected adapters (dependency inversion). Testable in Node.js without browser APIs.
- **packages/userscript/**: Single-file output via vite-plugin-monkey. All logic in page context. GM_* APIs isolated behind core adapter interfaces.
- **packages/extension/**: Manifest V3 with proper separation: background (service worker) for coordination, content script for DOM access, popup for UI. Uses chrome.* APIs behind the same adapter interfaces.
- **packages/time-server/**: Independent deployable. No shared code with browser-side packages. Different runtime, different concerns. Stateless design means it can be hosted on a free-tier platform (Cloudflare Workers, Vercel, Railway).
- **Monorepo via pnpm workspaces**: Shared packages/core is a workspace dependency, not published to npm. Both userscript and extension reference it locally.

## Architectural Patterns

### Pattern 1: Adapter Pattern for Platform APIs

**What:** Core business logic defines interfaces (IStorage, INetwork, INotification). Each platform (Tampermonkey, Chrome Extension) provides concrete implementations.

**When to use:** When the same business logic must run in two different JavaScript runtimes with different API surfaces.

**Trade-offs:**
- Pros: Core is testable without browser APIs. Adding a Firefox extension target later only requires a new adapter set.
- Cons: Indirection overhead. Simple direct calls become interface method calls.

**Example:**

    // packages/core/src/storage.ts -- interface only
    export interface IStorage {
      get<T>(key: string): Promise<T | null>;
      set<T>(key: string, value: T): Promise<void>;
    }

    // packages/userscript/src/gm-storage.ts -- GM adapter
    import type { IStorage } from "@taobao-snipe/core";
    export const gmStorage: IStorage = {
      async get<T>(key: string): Promise<T | null> {
        const raw = await GM.getValue(key);
        return raw as T ?? null;
      },
      async set<T>(key: string, value: T): Promise<void> {
        await GM.setValue(key, value);
      }
    };

    // packages/extension/src/chrome-storage.ts -- Chrome adapter
    import type { IStorage } from "@taobao-snipe/core";
    export const chromeStorage: IStorage = {
      async get<T>(key: string): Promise<T | null> {
        const result = await chrome.storage.local.get(key);
        return result[key] as T ?? null;
      },
      async set<T>(key: string, value: T): Promise<void> {
        await chrome.storage.local.set({ [key]: value });
      }
    };

### Pattern 2: Checkout State Machine

**What:** Taobao checkout is a multi-step page flow. Model it as an explicit finite state machine with defined transitions, not a sequence of await sleep() calls.

**When to use:** Any multi-page form submission flow where steps have dependencies and failure modes.

**Trade-offs:**
- Pros: Clear states make debugging easy. Failed transitions can be retried. Timeout handling is explicit per state.
- Cons: More code upfront than a procedural click(); wait(); click(); chain.

**Example:**

    // packages/core/src/checkout-fsm.ts
    export type CheckoutState =
      | "IDLE"
      | "WAITING_FOR_TIME"
      | "SELECTING_CART_ITEMS"
      | "CLICKING_CHECKOUT"
      | "ON_CONFIRM_PAGE"
      | "CONFIRMING_ORDER"
      | "ON_PAYMENT_PAGE"
      | "PAYING"
      | "SUCCESS"
      | "FAILED_CAPTCHA"
      | "FAILED_RISK_CONTROL"
      | "FAILED_SESSION_EXPIRED";

    export type CheckoutEvent =
      | "TIME_REACHED"
      | "CART_CHECKBOXES_CHECKED"
      | "CHECKOUT_BUTTON_FOUND"
      | "CONFIRM_PAGE_LOADED"
      | "ORDER_SUBMITTED"
      | "PAYMENT_PAGE_LOADED"
      | "PAYMENT_COMPLETED"
      | "ERROR_TIMEOUT"
      | "ERROR_CAPTCHA"
      | "ERROR_RISK_CONTROL";

    export const checkoutTransitions: Record<CheckoutState, Partial<Record<CheckoutEvent, CheckoutState>>> = {
      IDLE:              { TIME_REACHED: "SELECTING_CART_ITEMS" },
      SELECTING_CART_ITEMS: {
        CART_CHECKBOXES_CHECKED: "CLICKING_CHECKOUT",
        ERROR_TIMEOUT: "FAILED_RISK_CONTROL"
      },
      CLICKING_CHECKOUT: {
        CONFIRM_PAGE_LOADED: "ON_CONFIRM_PAGE",
        ERROR_TIMEOUT: "FAILED_RISK_CONTROL"
      },
      ON_CONFIRM_PAGE: {
        ORDER_SUBMITTED: "ON_PAYMENT_PAGE",
        ERROR_CAPTCHA: "FAILED_CAPTCHA",
        ERROR_RISK_CONTROL: "FAILED_RISK_CONTROL"
      },
      ON_PAYMENT_PAGE: {
        PAYMENT_COMPLETED: "SUCCESS",
        ERROR_CAPTCHA: "FAILED_CAPTCHA",
        ERROR_TIMEOUT: "FAILED_RISK_CONTROL"
      },
    };

### Pattern 3: Time Synchronization via Compensated Proxy

**What:** Do not trust the browser local clock. Do not directly call Taobao timestamp API from the browser (risk of rate-limiting/CORS). Instead, a lightweight Node.js server acts as a compensated time oracle.

**When to use:** When sub-100ms precision is needed for a time-sensitive action and the target server time is the authoritative clock.

**Trade-offs:**
- Pros: NTP-style compensation corrects for network latency. Caching prevents rate-limiting. Server can monitor Taobao API health.
- Cons: Introduces an external dependency (server must be up). Adds one network hop. If server is down, fallback to local clock + last-known offset.

**Flow (7 steps):**
1. Browser requests GET /api/time from time server.
2. Time server polls api.m.taobao.com/rest/api3.do?api=mtop.common.getTimestamp to get Taobao 13-digit millisecond timestamp.
3. Time server queries ntp.aliyun.com via NTP binary protocol (UDP port 123), computing clock offset using the 4-timestamp handshake: offset = ((t1-t0)+(t2-t3))/2.
4. Time server computes compensatedTime = taobaoTime + ntpOffset, returns JSON: { taobaoTime, compensatedTime, precision }.
5. Browser computes localOffset = compensatedTime - Date.now().
6. During sniping loop, effectiveTime = Date.now() + localOffset. When effectiveTime >= targetTime, trigger.
7. Browser re-polls every 30-60s before the sale, every 5s during the final minute.

## Data Flow

### Complete Sniping Flow

**[Phase 1 - SETUP, minutes before sale]** User opens cart.taobao.com. Script loads, detects cart page, injects control panel. User configures target time, SKU pre-selection, payment method. Script polls time server, computes local offset, begins countdown display. Script validates: cart items present, login session active, checkout button exists.

**[Phase 2 - SNIPE, at target time]** Timer fires: Date.now() + localOffset >= targetTime. Anti-detection wrapper applies random micro-delay (5-25ms) and synthetic MouseEvent. Script clicks cart item checkboxes, waits for DOM update via MutationObserver. Clicks checkout button, navigates to buy.taobao.com. Waits for confirm page elements (address, order summary) to render. Clicks submit order button, waits for response. Outcomes: SUCCESS (order ID received, proceed to payment) / CAPTCHA (stop, notify user) / RISK CONTROL (stop, notify user).

**[Phase 3 - PAYMENT]** Script detects Alipay cashier page type: Password-free enabled AND amount within limit: click confirm (fully automated) / Password input displayed: notify user to enter password within 15s (semi-automated) / QR code displayed: notify user to scan with phone (semi-automated).

**[Phase 4 - RESULT]** Notify user of outcome: SUCCESS (order ID) / FAILED (reason) / NEEDS_USER (required action). Persist result to storage for post-mortem analysis.

### Key Data Flows

1. **Time Sync Flow:** Browser polls time server (every 30-60s before sale, every 5s during final minute). Server returns compensated Taobao time. Browser maintains localOffset variable. All timing decisions use Date.now() + localOffset, never raw Date.now().

2. **Cart Selection Flow:** Script reads data-spm attributes on cart item rows to identify target SKU. Toggles checkboxes via dispatchEvent(new MouseEvent(...)). Waits for total price DOM element to update before proceeding.

3. **Order Submit Flow:** On confirm page, script verifies address and item details match expectations, then clicks submit. Response is detected via URL change or DOM mutation (not network interception, which is brittle).

4. **Error Recovery Flow:** Each FSM state has a timeout (typically 3-5s). On timeout, the current operation is retried up to N times. If retries exhaust, the FSM transitions to the appropriate failure state and notifies the user.

## Security Architecture

### Credential Isolation

**User Browser (Trusted Boundary):**
- Taobao Session (cookies, localStorage, indexedDB): Managed entirely by the browser. Our code NEVER reads cookie values, extracts auth tokens, sends credentials to any external server, or intercepts/modifies auth headers.
- Sniping Script (our code): Only does DOM interaction, time math, UI rendering. Only sends anonymous time requests to our server (no auth data). Only stores config (time, SKU) and results (order ID).

**Time Sync Server (No Credentials Ever Reach It):**
- No database, no user accounts, no logging of client IPs or request bodies
- Single endpoint: GET /api/time -> { timestamps }
- Stateless: any instance can serve any request

### Anti-Detection Architecture

| Detection Vector | Our Approach |
|-----------------|--------------|
| event.isTrusted === false | Use dispatchEvent(new MouseEvent(...)). Also use element.click() where React/Vue synthetic events bypass isTrusted checks. |
| Mouse coordinate patterns | Inject randomized clientX/clientY (5-50px variation around element center). |
| Click timing uniformity | Exponential distribution: mean 15ms, min 5ms, max 40ms. No fixed intervals. |
| DOM mutation observation | MutationObserver with {childList: true, subtree: true}. Never poll with setInterval/setTimeout. |
| navigator.webdriver flag | MV3 content scripts run in normal browsing context. NOT affected by --enable-automation. |
| Request pattern analysis | All HTTP through browser normal network stack with user real cookies. No programmatic fetch/XHR to Taobao endpoints. |
| Injected DOM detection | Minimal UI, positioned div (not iframe). Neutral visual styling. No unusual src attributes. |

## Scalability Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 1-10 users (MVP) | Time server: single Node.js process on free-tier hosting (Railway, Render, or Vercel Serverless). No scaling concerns. |
| 10-1000 users | Time server: add in-memory LRU cache with 1s TTL. Deploy behind CDN for geographic distribution. Still stateless. |
| 1000+ users | Time server: deploy multiple instances behind a load balancer. Maintain persistent background sync loop (poll Taobao every 200ms, serve cached result). Geographic edge deployment for latency-sensitive users. |

### Scaling Priorities

1. **First bottleneck:** Taobao timestamp API rate-limiting. Solution: cache on time server with 1-2s TTL. All users in the same time window share the same cached timestamp.
2. **Second bottleneck:** Time server latency for geographically distant users. Solution: deploy to multiple regions (Vercel global edge, Cloudflare Workers).
3. **Not a bottleneck:** The browser-side script runs entirely on the user machine. Load is per-user, not shared.

## Anti-Patterns

### Anti-Pattern 1: Direct HTTP Requests to Taobao from Browser

**What people do:** Use fetch() or GM_xmlhttpRequest to call Taobao internal APIs from the script.

**Why it is wrong:** Taobao anti-bot system detects cross-origin programmatic requests. Headers, cookie handling, and TLS fingerprints differ from normal browser navigation. CORS blocks most requests. This is the number one cause of worked in dev, blocked in production.

**Do this instead:** Always drive actions through the actual page DOM. Let the browser handle all HTTP requests naturally. The script clicks buttons, fills forms, and navigates pages -- it never sends raw HTTP requests to Taobao endpoints.

### Anti-Pattern 2: Relying on chrome.alarms for Sub-Second Timing

**What people do:** Use chrome.alarms.create() with a precise when timestamp for the sniping trigger.

**Why it is wrong:** chrome.alarms has minimum granularity of 30s in dev and 1 minute in production (Chrome Web Store policy). Completely unsuitable for millisecond-precision sniping.

**Do this instead:** The sniping timer must run in the content script (or page context for userscript) using a high-frequency loop that checks Date.now() + localOffset. The service worker only coordinates -- it tells the content script when to arm the fine-grained timer.

### Anti-Pattern 3: Sending Cookies or Auth Tokens to a Backend

**What people do:** Extract Taobao session cookies and send them to a backend server for faster order submission.

**Why it is wrong:** Massive security and trust violation. Exposes the user full Taobao account to a third party. Violates Taobao ToS.

**Do this instead:** All operations stay in the user browser. The only external communication is anonymous time-sync polling. This is the project core trust proposition.

### Anti-Pattern 4: Global Variables for Session State in Service Worker

**What people do:** Store session state in let variables at the top of service worker script.

**Why it is wrong:** Chrome terminates service workers after ~30s of inactivity. All in-memory state is lost on restart.

**Do this instead:** All persistent state goes through chrome.storage.local. In-memory state is only for the current sniping attempt. On worker start, hydrate from storage. The userscript variant uses GM_setValue/GM_getValue.

### Anti-Pattern 5: Hardcoded CSS Selectors

**What people do:** Hardcode selectors like #J_Go or .go-btn directly in the script.

**Why it is wrong:** Taobao deploys frequently. DOM structure and class names change without notice. A working script can silently fail after a Taobao deploy.

**Do this instead:** Maintain a versioned selector map with fallback chains. Each selector entry has a primary CSS selector, 2-3 fallback selectors, and a text-content-based fallback. Include a selector health-check function that runs on script load.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| api.m.taobao.com getTimestamp | HTTP GET from time server only (not from browser). Returns 13-digit millisecond Unix timestamp in JSON. | May be rate-limited. Time server must handle failures and fall back to NTP. |
| ntp.aliyun.com (port 123 UDP) | NTP binary protocol from time server only. Uses ntpsync npm package for multi-sample compensated sync. | More reliable than HTTP API but measures NTP time, not Taobao specific clock. Used as secondary/cross-validation source. |
| cart.taobao.com/cart.htm | Normal browser navigation. Script manipulates DOM on this page. | Entry point. User must be logged in with items in cart. |
| buy.taobao.com/auction/... | Browser navigation triggered by clicking checkout button. Script reads DOM on this page. | Confirm order page. Address and order summary must be verified before clicking submit. |
| Alipay cashier page | Browser redirect after order submission. Script detects payment page and attempts automated payment. | Payment page behavior varies by payment method, order amount, user risk profile, and Alipay current UI version. |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Core library -> Platform adapters | Interface implementation (compile-time) | Adapters injected at construction time. No runtime discovery. |
| Userscript -> Time server | GM_xmlhttpRequest (bypasses CORS) | Polling every 30-5s depending on proximity to target time. |
| Extension service worker -> Time server | fetch() from service worker context | Service workers have no CORS restrictions. |
| Extension popup -> Service worker | chrome.runtime.sendMessage | One-way commands (start, stop, update config). Popup never calls chrome.* APIs directly. |
| Extension service worker -> Content script | chrome.tabs.sendMessage | Commands: startTimer, stopTimer, timeSyncUpdate. Returns: status, errors. |
| Content script -> Page DOM | Direct DOM API access | Only component that touches the page. Uses MutationObserver, not polling. |

## Build Pipeline

Shared Core (TypeScript source, no platform deps) builds into two targets:

1. **vite-plugin-monkey** produces taobao-snipe.user.js (single file, with GM_* adapter implementations)
2. **@crxjs/vite-plugin** produces extension/ directory (manifest.json + background.js + content.js + popup.html), packaged as .zip

The time-server package is an independent build with separate deployment.

## Payment Architecture

### Why Payment Is the Hardest Part

Research confirms that Alipay has deprecated browser-based H5 payment for new merchant integrations (2019-onward). The payment cashier page after Taobao order submission may show:

- A QR code requiring phone scan (most common for current flows)
- A password input (legacy flow, increasingly rare)
- A small-amount password-free confirmation button (only if pre-configured in Alipay settings, limit 200-2000 RMB)

### Recommended Payment Strategy

Order submitted successfully -> Detect payment page type:
- **Password-free enabled AND amount within limit:** Click confirm button -> DONE (fully automated)
- **Password input displayed:** Notify user: Order created! Enter payment password within 15 seconds -> User types manually -> DONE (semi-automated)
- **QR code displayed:** Notify user: Order created! Scan QR code with Alipay app to complete payment -> User scans with phone -> DONE (semi-automated)

The script does NOT capture or automate password entry. The value proposition is getting the order created before competitors -- payment is the user responsibility with clear guidance from the script.

### Payment Constraints

- Script does NOT store or transmit payment passwords
- Script does NOT interact with Alipay API directly
- Payment phase is the only step where user intervention may be required
- MVP documentation must clearly state: Auto-payment requires pre-configured Alipay small-amount password-free. Without it, manual password entry or QR code scanning is needed.

## Build Order Implications

Based on dependency analysis, the recommended build order is:

### Phase 1: Core Library + Time Server
**Build first.** Everything else depends on these.
- Core library: interfaces, time math, FSM, selectors (testable in Node.js without browser)
- Time server: independent deployable, no browser dependencies
- Both can be developed and tested in complete isolation

### Phase 2: Tampermonkey Userscript
**Build second.** Single-file output is simpler to develop and iterate than a multi-context MV3 extension. Validates core logic against real Taobao pages.
- Imports core, provides GM_* adapters
- Direct DOM interaction (no service worker complexity)
- Fastest path to a working end-to-end sniping tool

### Phase 3: Chrome Extension Wrapper
**Build third.** Once the userscript works, the extension is primarily an adapter layer + manifest.json.
- Reuses 100% of core logic
- Adds: service worker coordinator, popup UI, content script bridge
- Adds: packaging, Chrome Web Store listing preparation

### Phase 4: Payment Automation
**Build last.** Payment is the most fragile and environment-dependent component. Depends on user Alipay configuration and Taobao current payment flow, both of which change.
- Can be iterated independently of the core sniping logic
- Falls back gracefully to manual intervention when automation is not possible

## Sources

- forrany/taobao-auto-clicker (GitHub) -- Tampermonkey sniping script reference architecture (MEDIUM confidence, docs-inferred)
- kaydenlsr/taobaosnap (GitHub) -- Python hybrid Selenium+Requests tool, time sync and checkout flow patterns (HIGH confidence, detailed third-party analysis)
- MV3 Architecture Best Practices 2026 (dev.to) -- Service worker patterns, storage, messaging (HIGH confidence, current)
- MV3 Migration Pitfalls (dev.to) -- Real-world gotchas from 17 extension migrations (HIGH confidence)
- Browser Extension Architecture, HuggingFace blog -- Typed messaging contracts, service worker as coordinator (HIGH confidence)
- Taobao Server Time API docs (CSDN) -- api.m.taobao.com getTimestamp endpoint (MEDIUM confidence, community-sourced)
- ntpsync npm package -- Multi-server NTP with outlier removal (HIGH confidence, package documentation)
- Taobao Open Platform official docs -- Confirms no public order creation/payment API exists (HIGH confidence, official)
- Alipay H5 Payment Deprecation official docs -- Confirms new merchants no longer support browser-based payment (HIGH confidence, official)
- vite-plugin-monkey (GitHub) -- Userscript build tooling (HIGH confidence)
- CRXJS Vite Plugin (GitHub) -- Chrome extension build tooling for Manifest V3 (HIGH confidence)

---
*Architecture research for: Taobao Snipe Helper*
*Researched: 2026-05-12*
