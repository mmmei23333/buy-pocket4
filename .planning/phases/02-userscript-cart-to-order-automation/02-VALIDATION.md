---
phase: 02
slug: userscript-cart-to-order-automation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-13
---

# Phase 02 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.1.6 |
| **Config file** | vitest.config.ts (currently core + time-server only, userscript project to be added) |
| **Quick run command** |  |
| **Full suite command** |  RUN  v4.1.6 D:/工程文件/buy pocket4 |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run - **After every plan wave:** Run  RUN  v4.1.6 D:/工程文件/buy pocket4
- **Before :** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | EXT-01 | — | N/A | unit |  | ❌ W0 | ⬜ pending |
| 02-01-02 | 01 | 1 | CART-01, CART-06 | T-01, T-05 | textContent not innerHTML, scoped CSS | unit |  | ❌ W0 | ⬜ pending |
| 02-01-03 | 01 | 1 | CART-01, CART-06, TIME-03 | T-01 | Config type guards for validation | unit |  | ❌ W0 | ⬜ pending |
| 02-02-01 | 02 | 2 | CART-02, CART-05 | T-05 | textContent for result messages | unit |  | ❌ W0 | ⬜ pending |
| 02-02-02 | 02 | 2 | CART-03, CART-04, CART-05 | T-01, T-04 | FSM errors mapped to Chinese, no sensitive data | unit |  | ❌ W0 | ⬜ pending |
| 02-03-01 | 03 | 3 | SAFE-04 | T-01, T-05 | Session check, selector health, time sync status | integration |  | ❌ W0 | ⬜ pending |
| 02-03-02 | 03 | 3 | CART-02, CART-03, CART-04 | — | N/A | unit |  | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ]  — jsdom setup and GM_* API mocks
- [ ]  — IStorage contract tests
- [ ]  — INetwork contract tests
- [ ]  — countdown display and color stages
- [ ]  — config form tests
- [ ]  — panel state machine tests
- [ ]  — result banner tests
- [ ]  — cart DOM scraping tests
- [ ]  — time sync client tests
- [ ]  — FSM orchestrator tests
- [ ]  — pre-flight dashboard tests
- [ ]  — AudioContext sound tests
- [ ]  — add userscript project configuration
- [ ]  — add test script

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| .user.js loads in Tampermonkey | EXT-01 | Requires Chrome + Tampermonkey extension | Install .user.js in Tampermonkey, navigate to cart.taobao.com, verify floating panel appears |
| Live Taobao DOM selector extraction | CART-02, CART-03, CART-04 | Requires active Taobao account and live cart page | Open cart.taobao.com with items, run selector extraction, verify all fallback selectors resolve |
| End-to-end sniping flow | CART-03, CART-04, CART-05 | Requires live Taobao session with real cart items | Configure target time, verify countdown fires trigger, checkout completes, result displayed |

---

## Validation Sign-Off

- [ ] All tasks have <automated> verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ]  set in frontmatter

**Approval:** pending
