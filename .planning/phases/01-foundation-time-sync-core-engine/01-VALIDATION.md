---
phase: 01
slug: foundation-time-sync-core-engine
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-12
---

# Phase 01 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.1.6 |
| **Config file** | Root: vitest.config.ts, Per-package: packages/*/vitest.config.ts |
| **Quick run command** | `pnpm vitest run --project=core --project=time-server` |
| **Full suite command** | `pnpm vitest run` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm vitest run --project=core --project=time-server`
- **After every plan wave:** Run `pnpm vitest run` (full suite)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 01-01-1 | 01-01 | 1 | — | — | N/A | config | `node -e config check` | ❌ W0 | ⬜ pending |
| 01-01-2 | 01-01 | 1 | — | — | N/A | config | `node -e scaffold check` | ❌ W0 | ⬜ pending |
| 01-01-3 | 01-01 | 1 | TIME-01, TIME-02, SAFE-05 | T-01-01 | Rate limit enforced | integration | `pnpm vitest run --project=time-server` | ❌ W0 | ⬜ pending |
| 01-02-1 | 01-02 | 2 | — | — | N/A | unit | `pnpm vitest run --project=core` | ❌ W0 | ⬜ pending |
| 01-02-2 | 01-02 | 2 | TIME-04 | — | N/A | unit | `pnpm vitest run --project=core` | ❌ W0 | ⬜ pending |
| 01-02-3 | 01-02 | 2 | SAFE-03 | — | N/A | unit | `pnpm vitest run --project=core` | ❌ W0 | ⬜ pending |
| 01-03-1 | 01-03 | 3 | — | — | N/A | unit | `pnpm vitest run --project=core` | ❌ W0 | ⬜ pending |
| 01-03-2 | 01-03 | 3 | SAFE-03 | — | N/A | unit | `pnpm vitest run --project=core` | ❌ W0 | ⬜ pending |
| 01-03-3 | 01-03 | 3 | SAFE-01, SAFE-02 | T-01-03 | WebDriver masked | unit | `pnpm vitest run --project=core` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `packages/time-server/src/index.test.ts` — TIME-01, SAFE-05
- [ ] `packages/time-server/src/compensator.test.ts` — TIME-02
- [ ] `packages/core/src/time.test.ts` — TIME-04
- [ ] `packages/core/src/anti-detect.test.ts` — SAFE-01, SAFE-02
- [ ] `packages/core/src/selectors.test.ts` — SAFE-03
- [ ] `packages/core/src/checkout-fsm.test.ts` — Success Criterion 3
- [ ] `packages/core/src/errors.test.ts` — D-16
- [ ] `vitest.config.ts` — root framework config
- [ ] `pnpm install` — workspace scaffold verification

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Time server deployment health | TIME-01 | Requires live deployment | `curl https://<deploy-url>/api/time` returns valid JSON with unix, iso, precision fields |
| Taobao API reachability | TIME-02 | External API dependency | Verify `GET api.m.taobao.com/rest/api3.do?api=mtop.common.getTimestamp` returns 200 |
| Rate limiting effectiveness | SAFE-05 | Requires concurrent requests | Send 100 requests in 60s window, verify 429 responses after limit |

---

## Threat Model Verification Map

| Threat | STRIDE | Plan | Task | Verification |
|--------|--------|------|------|-------------|
| DDoS polling | Denial of Service | 01-01 | 3 | Rate limit 60/min/IP — verify with concurrent requests |
| Timing attack | Info Disclosure | 01-01 | 3 | Timing variance is a feature, not a bug — no mitigation needed |
| Stack trace leak | Info Disclosure | 01-01 | 3 | NODE_ENV=production; verify no stack traces in error responses |
| DNS rebinding | Spoofing | 01-01 | 3 | Platform-level (Railway/Fly.io) — verify deployment platform handles |
| Request smuggling | Tampering | 01-01 | 3 | GET-only endpoint, no body parser — verify 405 on POST/PUT |
| WebDriver detection | Spoofing | 01-03 | 3 | maskWebdriver() — verify navigator.webdriver is falsy after masking |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
