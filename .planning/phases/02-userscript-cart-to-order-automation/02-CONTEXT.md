# Phase 2: Userscript - Cart-to-Order Automation - Context

**Gathered:** 2026-05-13
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers the Tampermonkey userscript that automates Taobao cart-to-order checkout. The script injects a floating control panel into cart.taobao.com, provides countdown display with millisecond precision, and at the target moment automatically selects the correct cart item, triggers checkout, and submits the order.

Depends on @taobao-snipe/core (Phase 1) for FSM, selector engine, anti-detection, and time utilities. Implements GM_* platform adapters for IStorage, INetwork, INotification.

Order confirmation page automation in scope. Payment is Phase 4.
</domain>

<decisions>
## Implementation Decisions

### Floating Panel Design
- **D-01:** Panel bottom-right of viewport (position: fixed; bottom: 20px; right: 20px)
- **D-02:** Draggable + minimizable (48px circular floating button when minimized)
- **D-03:** Dark semi-transparent theme, glass effect (backdrop-filter: blur())
- **D-04:** All state persisted via GM_setValue (position, minimized, config)
- **D-05:** Default size 380x300px, expand/collapse for config section
- **D-06:** Single-view mode, folded=countdown+status, expanded=config form. No tabs.
- **D-07:** Panel visible ONLY on cart.taobao.com. Confirm page uses minimal overlay.
- **D-08:** 200-300ms CSS transitions for open/minimize/expand, fade + slide
- **D-09:** Minimized: 48px circle with abbreviated countdown or status icon
- **D-10:** z-index: 2147483647, above all Taobao UI (popups, overlays, modals)
- **D-11:** First install: expanded with onboarding guide. Subsequent: restored state
- **D-12:** Header: tool icon (left) + title (center) + minimize button (right)
- **D-13:** Status dot: green (ready/success), yellow (syncing), red (error)
- **D-14:** Fully automatic trigger at countdown zero, no confirmation needed
- **D-15:** Glow border + deep shadow (box-shadow with spread)
- **D-16:** Sound alert on result only, success/failure chime. No countdown sounds.
- **D-17:** Red stop/abort button always visible. Cancel at any point.

### Configuration UX
- **D-18:** SKU input: cart DOM detection dropdown + manual text input fallback
- **D-19:** Quantity: numeric input 1-99, default 1. No +/- buttons.
- **D-20:** Target time: date picker + HH:MM:SS.ms input. Full datetime precision.
- **D-21:** Real-time validation: red border + inline error on invalid input
- **D-22:** Auto-save via GM_setValue on every change. No save button needed.
- **D-23:** No preset/template system in V1. Single configuration only.

### Countdown Display
- **D-24:** Millisecond precision: HH:MM:SS.ms format. Ms animates in real-time.
- **D-25:** Three-stage color: white (>1min), yellow (<1min), red+pulse (<10s)
- **D-26:** Zero moment: white/green flash, panel highlight, text switches to sniping
- **D-27:** Monospace large digits (28-32px, Consolas/Courier)
- **D-28:** Target time displayed above countdown for confirmation
- **D-29:** Sync precision label below countdown, updates each re-sync

### Pre-flight Dashboard (SAFE-04)
- **D-30:** T-5min auto-expand panel showing check results inline. No modal.
- **D-31:** Four checks: Login, Time Sync, Selector Health, Target Detectable
- **D-32:** Failed: red highlight + warning + fix instruction. Does NOT block.
- **D-33:** First check T-5min, refresh every 30 seconds until trigger
- **D-34:** Compact pass/fail icons default. Click to expand diagnostic details.

### Claude Discretion
- Exact CSS values within design parameters set above
- Internal state management structure
- Error message wording (from SnipeError codes)
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Definition
- .planning/PROJECT.md -- Project scope, constraints, key decisions
- .planning/REQUIREMENTS.md -- 24 v1 requirements; Phase 2: CART-01 to CART-06, TIME-03, SAFE-04, EXT-01
- .planning/ROADMAP.md -- Full 4-phase roadmap with success criteria

### Phase 1 Context
- .planning/phases/01-foundation-time-sync-core-engine/01-CONTEXT.md -- Monorepo layout, selector config, platform interfaces, FSM design, time sync API

### Core Library Source (Phase 1 output)
- packages/core/src/index.ts -- Barrel export: 7 symbol groups
- packages/core/src/interfaces.ts -- IStorage, INetwork, INotification adapters
- packages/core/src/checkout-fsm.ts -- 13-state FSM with transition table
- packages/core/src/selectors.ts -- resolveSelector() with 3-level fallback, validateSelectors()
- packages/core/src/selectors/selectors-v1.json -- Placeholder; MUST populate with live DOM selectors
- packages/core/src/time.ts -- getMonotonicTime(), getEffectiveTime(), computeLocalOffset()
- packages/core/src/anti-detect.ts -- maskWebdriver(), randomizeClick(), createHumanMouseEvent()

### Research (Phase 1)
- .planning/research/ARCHITECTURE.md -- Adapter pattern, FSM design, time proxy pattern
- .planning/research/PITFALLS.md -- CAPTCHA triggers, selector brittleness, HTTP time sync ceiling

### Project Conventions
- CLAUDE.md -- Technology stack constraints, build configuration (vite-plugin-monkey)
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Core library barrel (@taobao-snipe/core): All 7 export groups via workspace:*
- createFSM(): Checkout orchestration, state transitions driven by DOM events
- resolveSelector(): Maps selectors-v1.json entries to live DOM elements
- validateSelectors(): Powers pre-flight selector health check directly
- getEffectiveTime() / getMonotonicTime(): Countdown rendering and trigger timing
- maskWebdriver(): Called at script startup before Taobao JS evaluates
- randomizeClick(): Applied to every automated click during checkout

### Established Patterns
- Adapter: IStorage->GM_setValue/GM_getValue, INetwork->GM_xmlhttpRequest, INotification->GM_notification
- ESM-only: type:module, .js extensions, Vitest, vite-plugin-monkey

### Integration Points
- packages/userscript/src/ -- New source: GM adapters, panel UI, checkout orchestrator, pre-flight
- packages/core/src/selectors/selectors-v1.json -- MUST populate with real selectors
- GM_xmlhttpRequest to time server /api/time for sync (cross-origin)
- Panel DOM via GM_addStyle + document.body.appendChild at @run-at document-start
</code_context>

<specifics>
## Specific Ideas

### Panel Visual Reference
- Dark glass-morphism: #1a1a2e background, semi-transparent, backdrop blur
- Tech/terminal feel, distinct from Taobao e-commerce UI
- Monospace countdown reminiscent of digital clock displays

### Interaction Flow
1. User navigates to cart.taobao.com, panel appears bottom-right
2. First visit: panel expanded with brief guide; subsequent: restored state
3. User sets SKU (auto-detect or manual), quantity, target time
4. T-5min: panel expands showing pre-flight checks
5. T-0: countdown flashes, FSM fires, checkout executes automatically
6. Result: success chime+green OR failure tone+red with reason

### Anti-Detection Integration
- maskWebdriver() immediately at script startup
- All clicks through randomizeClick() with human-like trajectory
- exponentialDelay() between checkout steps
</specifics>

<deferred>
## Deferred Ideas

None -- discussion stayed within phase scope.
</deferred>

---

*Phase: 02-userscript-cart-to-order-automation*
*Context gathered: 2026-05-13*
