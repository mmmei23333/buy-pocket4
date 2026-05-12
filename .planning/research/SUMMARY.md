# Project Research Summary

**Project:** Taobao Snipe Helper
**Domain:** Browser-side e-commerce auto-purchase / snipe tool
**Researched:** 2026-05-12
**Confidence:** MEDIUM-HIGH (stack and architecture are HIGH confidence; pitfalls have community-report dependency; features synthesized from 3 files since FEATURES.md is missing)

## Executive Summary

This is a browser-side Taobao sniping tool that helps users win millisecond-competitive product launches. Unlike traditional Python+Selenium bot approaches that leave detectable traces and fail at Taobao login wall, this project runs inside the user real Chrome browser as a Tampermonkey userscript and Chrome Extension, inheriting the user authenticated session and genuine browser fingerprint.

The recommended approach has four deployable units sharing a single core library: (1) a platform-agnostic core implementing time math, a checkout finite state machine, DOM selectors, and anti-detection utilities; (2) a Tampermonkey userscript as the primary target, providing the fastest path to a working end-to-end tool; (3) a Chrome Extension (Manifest V3) as the secondary packaged distribution; and (4) a lightweight Node.js time-sync server that proxies Taobao timestamp API and applies NTP-style latency compensation. The browser-extension approach is the single strongest architectural decision -- it avoids the entire Selenium/headless-browser detection surface by running in a real browser session.

The key risks are: (a) Taobao slider CAPTCHA triggered by detectable automation fingerprints -- mitigated by using real browser APIs (no CDP, no webdriver flags) and randomized click timing; (b) DOM selector brittleness caused by Taobao React CSS Modules and A/B testing -- mitigated by a centralized versioned selector map with multi-level fallbacks (data-attributes first, text content second, partial class matches third); and (c) HTTP-based time sync being fundamentally limited to 50-200ms precision -- mitigated by a conservative earlier-trigger strategy, multi-sample best-of-N polling, and per-second re-sync in the final countdown. Pre-flight validation (session, selectors, time sync, payment readiness) is the single highest-ROI feature across all phases.

## Key Findings

### Recommended Stack

**Source:** STACK.md (HIGH confidence, verified via npm registry, official docs, and DeepWiki)

The stack is a TypeScript monorepo (pnpm workspaces) with Vite as the universal build toolchain. vite-plugin-monkey produces the Tampermonkey userscript; @crxjs/vite-plugin produces the Chrome Extension from identical core source. The only backend component is a stateless Express 5 Node.js server using ntp-time-sync for compensated time oracle duties. No UI framework is used for the snipe panel -- vanilla TypeScript DOM manipulation wins on bundle size and initialization speed.

**Core technologies:**
- TypeScript ^6.0.3: Primary language for all targets -- type safety for complex DOM interaction and async flows; vite-plugin-monkey ships full GM API type definitions
- Vite ^8.0.12 + pnpm workspaces: Monorepo build toolchain; HMR in dev mode accelerates DOM manipulation debugging; pnpm required by create-monkey scaffolding
- vite-plugin-monkey ^8.0.5: Userscript build engine -- auto-generates metadata headers, supports TypeScript and CSS modules, provides HMR dev server
- @crxjs/vite-plugin ^2.4.0: Chrome Extension build engine (Manifest V3) -- converts Vite output into valid MV3 extension with auto-generated manifest.json
- Express ^5.2.0 + ntp-time-sync ^0.5.0: Stateless time sync microservice -- queries multiple NTP pool servers plus Taobao timestamp API, caches offset, serves GET /time and GET /sync endpoints

**What to avoid:** Puppeteer/Playwright/Selenium (headless traces, CDP detection, login wall), any UI framework for the snipe panel (30-100KB overhead, delays MutationObserver setup), NTP over UDP from browser (browsers cannot send raw UDP), hardcoded CSS selectors, setTimeout/setInterval for timing (timer drift).

### Expected Features

**Source:** Synthesized from PROJECT.md, ARCHITECTURE.md, and PITFALLS.md (MEDIUM confidence -- no dedicated FEATURES.md research file exists; features are inferred from cross-file references and PROJECT.md active requirements)

**Must have (table stakes):**
- Cart page item selection and checkout button automation -- users expect the tool to navigate the full checkout flow
- Time synchronization with Taobao server clock -- the core differentiator; 50ms precision target via compensated proxy pattern
- Scheduled snipe trigger firing at target time -- the fundamental action of the tool
- Order submission through the confirm page -- completes the purchase; without this the tool is useless
- Tampermonkey userscript distribution (.user.js) -- primary delivery mechanism for technical users
- Result notification (success / failure / captcha / risk control) -- users need to know what happened
- Config persistence (SKU, quantity, payment method, target time) -- via GM_setValue / chrome.storage.local

**Should have (competitive):**
- Chrome Extension packaged version (.crx/.zip) -- reaches non-technical users who cannot install Tampermonkey
- Payment automation (password-free mode) -- from order creation to paid status without user intervention when pre-configured
- Pre-flight validation (session, selectors, time sync, payment readiness) -- catches 80% of failure modes before the event
- Floating control panel with millisecond-precision countdown -- user visibility into tool readiness
- Anti-detection behavior simulation (randomized click timing, synthetic MouseEvent coordinates, late-start strategy) -- prevents session poisoning before the event
- Selector fallback chains with centralized versioned configuration -- survives Taobao DOM changes between events

**Defer (v2+):**
- Multi-platform support (JD.com, Pinduoduo) -- explicitly out of scope per PROJECT.md; validate on Taobao first
- Multi-account concurrent sniping -- anti-fraud risk too high; single-account priority
- Product-detail-page direct sniping (non-cart path) -- cart path is more stable and lower-friction per research
- CDP-based click injection for isTrusted bypass -- CDP usage is itself detectable; prioritize DOM-level alternatives first
- Automated slider CAPTCHA solving -- computationally infeasible to do reliably; detection and user alert is the correct approach

### Architecture Approach

**Source:** ARCHITECTURE.md (HIGH confidence, sourced from reference implementations, MV3 best practices, and official docs)

The system has three deployable units sharing one core library. A monorepo with packages/core/, packages/userscript/, packages/extension/, and packages/time-server/ via pnpm workspaces.

**Major components:**
1. Shared Core Library (packages/core/) -- Platform-agnostic business logic: time offset computation, checkout finite state machine, DOM selector engine with fallback chains, anti-detection utilities, abstract storage/network/notification interfaces. Zero platform dependencies. Testable in Node.js without browser APIs.
2. Tampermonkey Userscript (packages/userscript/) -- Primary target. Single-file .user.js via vite-plugin-monkey. Runs at document-start to install MutationObserver before Taobao JS renders. Uses GM APIs behind core adapter interfaces.
3. Chrome Extension MV3 (packages/extension/) -- Packaged version. Service Worker coordinates timing and storage; Content Script is a thin DOM bridge; Popup provides configuration UI. Uses chrome.storage.local, chrome.runtime.sendMessage, chrome.alarms (for coordination only, not sub-second timing).
4. Time Sync Server (packages/time-server/) -- Independent deployable. Stateless Express server polling Taobao timestamp API + NTP pools. Applies compensated NTP-style offset calculation. Returns JSON with compensatedTime and precision. Designed for free-tier hosting.

**Three key patterns:**
- Adapter Pattern -- Core defines IStorage, INetwork, INotification interfaces. Userscript provides GM adapters; Extension provides chrome.* adapters. Adding Firefox later only needs new adapters.
- Checkout State Machine -- Explicit FSM with defined states (IDLE through SUCCESS/FAILED variants) and transitions, not procedural click-and-sleep chains. Each state has timeout handling, retry logic, and failure transitions.
- Compensated Time Proxy -- Do not trust browser local clock or call Taobao API directly from browser. Server acts as time oracle with NTP compensation. Browser maintains localOffset and triggers when Date.now() + localOffset reaches targetTime.

### Critical Pitfalls

**Source:** PITFALLS.md (MEDIUM confidence -- strong on technical mechanisms; Taobao-specific thresholds from community reports may shift)

1. Slider CAPTCHA from automation fingerprints -- Taobao proprietary anti-bot performs deep behavioral trajectory analysis and collects 50+ browser fingerprint dimensions. Once flagged, the session is poisoned with escalating friction (SMS verification, forced re-login, account cooldown). Avoid by: running in real Chrome browser (not headless); never using CDP for critical clicks; maintaining locale/timezone consistency (zh-CN / Asia/Shanghai); randomizing click delays by 5-50ms with exponential distribution.

2. DOM selector brittleness from React CSS Modules and A/B testing -- Selectors that worked 12 hours before launch can silently fail at launch time due to new CSS class hashes, A/B test variant assignment, or marketing overlays. This is the number one maintenance failure mode. Avoid by: priority hierarchy (data-* attributes first, then text content, then partial class matches); centralizing ALL selectors in a versioned configuration object; 3-4 fallback selectors per critical element; pre-flight selector validation before every event.

3. HTTP-based time sync cannot achieve true 50ms precision -- Browser JS cannot send raw UDP; all solutions use HTTP/HTTPS which adds TCP handshake, TLS negotiation, and variable network jitter. Chrome extensions add 5-20ms IPC overhead. Avoid by: multi-sample best-of-N strategy (5-10 rapid requests, discard outliers); conservative trigger strategy (aim 100-150ms early); performance.now() for local timing (monotonic clock); per-second re-sync in final countdown.

4. Payment flow silent failures -- Order is created but payment silently fails due to password-free quota exceeded, Huabei unsupported by merchant, insufficient balance, or risk-triggered password demand. Order sits unpaid and expires after 30 minutes. Avoid by: pre-flight payment readiness check hours before event; guided setup wizard for Alipay configuration; immediate loud alert (visual and audio) when password prompt or error page detected; transparent documentation that auto-payment requires pre-configured small-amount password-free payment.

5. Pre-event rate limiting poisons the session -- Script polling every 2 seconds 30 minutes before launch creates a trivially detectable behavioral pattern. Session is flagged by launch time. Avoid by: late-start strategy (script dormant until 3-5 minutes before target); irregular polling intervals with randomized jitter; immediate backoff on any slow/error response; single pre-flight request at T-30s.

## Implications for Roadmap

Based on combined research, the recommended phase structure follows a strict dependency chain: core library and time server must exist before any browser target can function; the userscript is the simpler, faster-to-iterate target that validates against real Taobao pages; the extension reuses all core logic with an adapter shim; payment automation depends on the checkout flow being stable.

### Phase 1: Core Library + Time Sync Server
**Rationale:** Everything else depends on these two packages. Core defines the interfaces, FSM, time math, selectors, and anti-detection utilities. Time server is the time oracle that all browser targets poll. Both can be developed and tested in complete isolation (Node.js, no browser needed). Selector configuration and FSM state definitions must be correct before any DOM interaction code is written.

**Delivers:**
- packages/core/ npm workspace package with: time offset math, checkout FSM (all states and transitions), versioned selector map with fallback chains, anti-detection utilities, abstract platform interfaces (IStorage, INetwork, INotification)
- packages/time-server/ with: Express 5 HTTP server, Taobao timestamp API polling, NTP multi-sample compensated sync, /api/time and /api/sync endpoints, in-memory cache with configurable TTL
- Unit tests for core library in Node.js (no browser needed)
- Server deployable to free-tier hosting

**Addresses features:** Time synchronization, checkout state machine, selector configuration, anti-detection foundation
**Avoids pitfalls:** DOM selector brittleness (centralized selectors from day one), time sync precision (NTP compensation architecture), single-path checkout (FSM with failure states designed upfront)
**Research flag:** Standard patterns -- Express HTTP server, NTP time sync, FSM implementation. Skip research-phase.

### Phase 2: Tampermonkey Userscript (Primary Target)
**Rationale:** Single-file output is simpler to develop and iterate than a multi-context MV3 extension. Direct DOM interaction without service worker complexity. Fastest path to a working end-to-end sniping tool that validates core logic against real Taobao pages. This is where the majority of anti-detection work happens since userscript runs in page context.

**Delivers:**
- packages/userscript/ with: main.ts entry (panel injection, timer wiring, MutationObserver setup), floating control panel UI (vanilla TypeScript), GM_* storage/network/notification adapters
- vite-plugin-monkey build producing single taobao-snipe.user.js
- End-to-end checkout flow: cart selection, checkout click, confirm page, order submission
- Pre-flight validation: session check, selector health check, time sync verification
- Countdown display with millisecond precision
- Result notification via GM_notification
- document-start run-at for MutationObserver installation before Taobao JS

**Uses:** Core library (workspace dependency), vite-plugin-monkey, GM APIs, performance.now() for timing, MutationObserver for DOM synchronization
**Implements:** Adapter pattern for GM APIs, checkout FSM instantiation, anti-detection click wrapper, time sync polling loop

**Addresses features:** Cart item selection, checkout automation, order submission, config persistence, result notification, pre-flight validation, countdown display
**Avoids pitfalls:** Slider CAPTCHA (real browser session, randomized delays, late-start strategy), isTrusted rejection (test all critical buttons early, identify workarounds), stale element references (query-then-immediately-act pattern, MutationObserver synchronization), pre-event rate limiting (late-start strategy, irregular polling)
**Research flag:** Needs research -- Taobao DOM selectors for current page version (May 2026). Selector extraction from live pages is essential and time-bound. Run gsd-research-phase for selector validation against cart.taobao.com, buy.taobao.com, and Alipay cashier page.

### Phase 3: Chrome Extension Wrapper (Secondary Target)
**Rationale:** Once the userscript works end-to-end, the extension is primarily an adapter layer plus manifest.json. Reuses 100% of core logic. Adds service worker coordination, popup UI, and packaging. The key challenge is MV3 context separation -- service worker handles time sync polling and coordination, content script is a thin DOM bridge, popup handles configuration.

**Delivers:**
- packages/extension/ with: Service Worker (alarms for coordination, storage management, time sync polling), Content Script (DOM bridge only, imports core logic), Popup UI (same functionality as userscript panel but in extension popup), chrome.* adapter implementations
- @crxjs/vite-plugin build producing valid MV3 extension directory
- Packaged .crx and .zip via crx3
- Same end-to-end checkout flow as userscript, validated independently

**Uses:** Core library (workspace dependency), @crxjs/vite-plugin, chrome.storage.local, chrome.runtime.sendMessage, chrome.alarms (coordination only, not timing), crx3 for packaging
**Implements:** Chrome adapter set (chromeStorage, chromeNetwork, chromeNotification), service worker coordinator, content script bridge

**Addresses features:** Chrome Extension distribution, popup configuration UI, non-technical user installation path
**Avoids pitfalls:** Service Worker state loss (all persistent state in chrome.storage.local, hydrate on start), IPC timing overhead (content script handles all time-critical operations directly), all_urls permission scope (restrict to *.taobao.com, *.tmall.com, *.alipay.com, time-sync origin)
**Research flag:** Standard patterns -- MV3 extension architecture is well-documented. Skip research-phase. However, note that @crxjs/vite-plugin 2.4.0 compatibility with Vite 8 should be confirmed during setup.

### Phase 4: Payment Automation + Polish
**Rationale:** Payment is the most fragile and environment-dependent component. It depends on user Alipay configuration, current payment flow, order amount, and real-time risk scoring -- all of which change independently of the core sniping logic. Payment is also the only step where user intervention may be required even in the best case. This phase value is detecting the payment scenario (auto vs. semi-auto vs. manual) and guiding the user appropriately, not guaranteeing fully automated payment.

**Delivers:**
- Payment page type detection (password-free confirm button / password input / QR code)
- Auto-confirm for password-free small-amount payments
- User alert for password input (15-second countdown notification)
- User alert for QR code scanning
- Guided setup wizard for Alipay configuration (payment priority, password-free activation)
- Dry-run capability (validates full flow without placing order)
- Error panel with user-facing diagnostic messages
- Comprehensive logging for post-mortem analysis

**Addresses features:** Payment automation (password-free path), payment failure handling, Alipay setup guidance
**Avoids pitfalls:** Payment flow breakage (pre-flight payment readiness, amount threshold awareness, source fallback detection), silent failure (immediate loud alert on password/QR code prompt), credential safety (never store or transmit passwords)
**Research flag:** Needs research -- Alipay payment page DOM structure is the most volatile surface. Current (May 2026) payment page types must be reverse-engineered. Run gsd-research-phase for payment page analysis across multiple payment scenarios.

### Phase Ordering Rationale

- Dependency chain is strict: Core library and time server have zero upstream dependencies and are required by all downstream phases. They are Phase 1 by necessity.
- Userscript before extension: The single-file, single-context userscript is simpler to build, debug, and iterate than the multi-context MV3 extension. Building the userscript first validates the entire business logic against real Taobao pages. The extension then becomes a thin adapter layer on proven core logic.
- Payment last: Payment automation depends on the checkout flow being stable, but more importantly, it depends on Alipay current payment UI -- which is the single most volatile surface in the entire stack. Isolating payment as Phase 4 means earlier phases are not blocked by payment uncertainty and the checkout sniping core can be validated independently.
- Anti-detection is NOT a separate phase: It is a cross-cutting concern addressed in every phase. Phase 1 bakes in anti-detection architecture (FSM, centralized selectors, adapted interfaces). Phase 2 implements behavioral anti-detection (randomized timing, late-start strategy, MutationObserver). Phase 3 ensures extension-specific anti-detection (no CDP leakage, minimal permissions).
- Pre-flight validation spans Phase 2 and Phase 4: Basic pre-flight (session, selectors, time sync) in Phase 2. Payment pre-flight in Phase 4.

### Research Flags

Phases likely needing deeper research during planning (gsd-research-phase):

- Phase 2 (Userscript): Live Taobao DOM selector extraction. Selectors on cart.taobao.com, buy.taobao.com, and order confirm page change frequently. Must capture current (May 2026) selector chains with fallbacks. Also: verify which critical buttons enforce event.isTrusted checks on current Taobao pages.
- Phase 4 (Payment): Alipay payment page DOM structure analysis. Payment page behavior varies by payment method, order amount, user risk profile, and Alipay UI version. Must reverse-engineer current payment page types (password-free confirm, password input, QR code) and their detection signatures.
- Cross-cutting (Phase 2+): m_h5_tk token lifecycle validation. Token encoding format and expiration behavior need empirical confirmation. The token encoded expiry timestamp format must be parsed correctly for pre-flight session validation.

Phases with well-documented patterns (skip gsd-research-phase):

- Phase 1 (Core + Time Server): Express HTTP API, NTP time sync protocol, FSM implementation, TypeScript monorepo setup -- all standard, well-documented patterns.
- Phase 3 (Chrome Extension): MV3 service worker lifecycle, chrome.storage API, @crxjs/vite-plugin build pipeline -- well-documented with official sources and community examples.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Versions verified via npm registry and DeepWiki. Compatibility cross-referenced. Stack decisions sourced from production reference architectures (Voice Over Translation multi-target build). |
| Features | MEDIUM | No dedicated FEATURES.md research file exists. Features are synthesized from PROJECT.md active requirements, ARCHITECTURE.md data flows, and PITFALLS.md phase mappings. The feature list is complete but was not independently researched by a features agent. |
| Architecture | HIGH | Sourced from reference Taobao sniping implementations (forrany/taobao-auto-clicker, kaydenlsr/taobaosnap), MV3 best practices (dev.to 2026, HuggingFace blog), official Chrome Extension docs, and Alipay Open Platform. Multi-source agreement on adapter pattern and FSM approach. |
| Pitfalls | MEDIUM | Technical mechanisms are strong (CDP detection, DOM mutation, time sync physics). Taobao-specific thresholds (slider trigger conditions, rate limit windows, m_h5_tk exact lifespan) are from community reports and may shift with Taobao evolving defenses. Payment flow behavior is the least certain due to Alipay UI volatility. |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- FEATURES.md missing: The features researcher either did not complete or the file was not written. Feature requirements exist in PROJECT.md and are referenced across STACK.md, ARCHITECTURE.md, and PITFALLS.md, so synthesis is possible. The orchestrator should decide whether to re-run the features researcher or proceed with the synthesized feature list.
- Taobao DOM selector freshness: Selector research is inherently time-bound. The selectors documented in reference projects may already be stale. Phase 2 planning must include live selector validation against current (May 2026) Taobao pages. This is flagged as a research-phase need.
- Alipay payment page volatility: The payment page DOM structure and behavior are the least predictable surface. Phase 4 planning must include fresh payment page analysis. The architecture graceful degradation (alert user when automation impossible) mitigates this uncertainty.
- m_h5_tk token exact lifecycle: Community sources report 30 minutes to several hours. Empirical validation on a live session is needed during Phase 2 development. The architecture already includes token expiry parsing and pre-flight session validation.
- Time sync precision ceiling in practice: The 50ms target is ambitious for HTTP-based sync. The architecture conservative trigger strategy (aim early, wait at confirm step) and best-of-N sampling mitigate this. The actual precision floor should be measured during Phase 2 with real network conditions.

## Sources

### Primary (HIGH confidence)
- vite-plugin-monkey npm registry and DeepWiki -- build process, template configuration, GM API type definitions
- CRXJS Vite Plugin GitHub -- Manifest V3 extension build pipeline
- ntp-time-sync npm registry -- NTP delta computation algorithm and API
- Tampermonkey official documentation -- GM_xmlhttpRequest, GM_setValue, GM_getValue API references
- Chrome Extension MV3 documentation -- chrome.storage, chrome.runtime, service worker lifecycle
- Express 5 release notes -- native Promise support, current stable API
- TypeScript 6.x release notes -- language features and tooling
- kaydenlsr/taobaosnap (GitHub) -- time sync and checkout flow patterns in production Taobao snipe tool
- MV3 Architecture Best Practices 2026 (dev.to) -- service worker patterns, storage, messaging
- Alipay Open Platform official docs -- H5 payment deprecation confirmation, fund authorization docs

### Secondary (MEDIUM confidence)
- forrany/taobao-auto-clicker (GitHub) -- Tampermonkey sniping script reference architecture (docs-inferred)
- Taobao Server Time API docs (CSDN) -- api.m.taobao.com getTimestamp endpoint (community-sourced)
- Voice Over Translation multi-target build -- reference architecture for userscript + extension dual output
- ntpsync GitHub -- multi-server NTP with outlier removal implementation
- Browser Extension Architecture (HuggingFace blog) -- typed messaging contracts, service worker coordination
- MV3 Migration Pitfalls (dev.to) -- real-world gotchas from 17 extension migrations

### Tertiary (LOW confidence -- community reports, needs validation)
- Taobao slider CAPTCHA behavioral analysis (CSDN 2025) -- specific detection dimensions and thresholds
- Taobao cookie/token lifecycle reverse-engineering (cnblogs, programmersought) -- m_h5_tk encoding and expiry
- Oil Monkey Chinese forum click event anti-crawler discussions -- isTrusted detection patterns on Taobao
- GreasyFork scripts 563097, 549937 -- reference NTP sync and multi-platform snipe implementations
- Taobao Platform Cookie Notice (2025-09-02) -- official cookie classification
- Community reports on Taobao slider behavior (Yingdao, Juejin, Huawei Cloud blog) -- behavioral detection anecdotes

---
*Research completed: 2026-05-12*
*Ready for roadmap: yes*
*Note: FEATURES.md is missing from the research directory. Feature synthesis was performed from PROJECT.md, ARCHITECTURE.md, and PITFALLS.md.*
