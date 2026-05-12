# Phase 01: Foundation - Time Sync & Core Engine - Research

**Researched:** 2026-05-12
**Domain:** Node.js time sync microservice + platform-agnostic TypeScript core library (FSM, selectors, anti-detection)
**Confidence:** HIGH

## Summary

This phase delivers two independently deployable foundations: a Node.js Express 5 time sync server that polls Taobao's timestamp API and applies NTP compensation, and a shared core library providing checkout FSM, DOM selector engine, and anti-detection utilities. Both are testable in pure Node.js with Vitest -- no browser required for Phase 1.

The time server is a stateless HTTP oracle: GET /api/time returns {unix, iso, precision} with server-side NTP compensation applied. Eager startup fetch + 60s background refresh. Rate-limited at 60 req/min per IP via express-rate-limit. No auth. Returns HTTP 503 on Taobao API failure (no stale cache).

The core library is ESM-only, platform-agnostic TypeScript consumed via workspace:*. Abstract interfaces (IStorage, INetwork, INotification) for future browser targets. Checkout FSM with typed transitions and timeout handling. Selector engine reads versioned JSON config with 3-level fallback. Anti-detection utilities for navigator.webdriver and click trajectories.

**Primary recommendation:** Build time server and core library in parallel under a pnpm workspace monorepo. Both are self-contained Node.js artifacts with full Vitest coverage. No browser testing required until Phase 2.
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Flat packages/ layout -- packages/core, packages/userscript, packages/extension, packages/time-server. One npm package per deployable.
- **D-02:** Inter-package dependencies use workspace:* protocol (pnpm). Core consumed as "@taobao-snipe/core": "workspace:*".
- **D-03:** Root tsconfig.json with shared compilerOptions, per-package tsconfig.json extends root.
- **D-04:** Time-server is standalone -- does NOT depend on packages/core. Own time offset math in a few dozen lines.
- **D-05:** GET /api/time returns {unix: number, iso: string, precision: number}. Server handles all NTP compensation internally.
- **D-06:** Startup eager fetch + periodic 60s background refresh. First request always fast.
- **D-07:** When Taobao API unreachable -> return HTTP 503. No stale cache fallback.
- **D-08:** No authentication. express-rate-limit at 60 req/min per IP.
- **D-09:** Versioned JSON config files: selectors-v1.json, selectors-v2.json.
- **D-10:** Bundled at build time via static import. No runtime fetch for v1.
- **D-11:** 3-level fallback priority: data-* attributes -> text content matching -> partial CSS class match.
- **D-12:** Selectors organized by page: { cart: {...}, orderConfirm: {...}, payment: {...} }.
- **D-13:** Single barrel export from @taobao-snipe/core. Tree-shaking handles unused code.
- **D-14:** Vitest for testing. Vite-native, TypeScript out of the box, jest-compatible API.
- **D-15:** ESM-only ("type": "module"). Node 22 + Vite both handle ESM natively.
- **D-16:** Custom error hierarchy: SnipeError base class with FSMError, SelectorError, TimeSyncError subclasses.

### Claude's Discretion

No areas explicitly deferred to Claude -- all decisions captured above.

### Deferred Ideas (OUT OF SCOPE)

None -- discussion stayed within phase scope.
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| TIME-01 | Time sync API endpoint returning compensated Taobao time with <100ms precision | Express 5 + ntp-time-sync provides NTP-compensated Taobao time |
| TIME-02 | NTP-style multi-sample offset computation via 4-timestamp algorithm | 4-timestamp NTP algorithm documented; ntp-time-sync handles multi-sample |
| TIME-04 | monotonic clock timing using performance.now() for snipe trigger | Core lib exports timing utility using performance.now() |
| SAFE-01 | Browser fingerprint hardening: mask navigator.webdriver | Object.defineProperty on navigator.webdriver |
| SAFE-02 | Human behavior simulation: randomized click trajectories | Bezier curve trajectory + exponential delay distribution |
| SAFE-03 | DOM selector multi-level fallback: data-attr -> text -> class | Versioned JSON config + 3-level resolution engine |
| SAFE-05 | Taobao session/payment stays local; time server stateless | Architecture enforced: no DB, no auth, no body logging |

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| TIME-01: Time sync HTTP endpoint | API / Backend | -- | Express 5 server is the sole owner |
| TIME-02: NTP-style offset computation | API / Backend | -- | Server applies NTP; clients get pre-compensated result |
| TIME-04: performance.now() monotonic timing | Browser / Client | Shared Core | Core exports utility; execution in browser at runtime |
| SAFE-01: navigator.webdriver masking | Browser / Client | -- | Must execute in page context where navigator exists |
| SAFE-02: Click trajectory randomization | Browser / Client | -- | Requires DOM positions + MouseEvent dispatch |
| SAFE-03: DOM selector fallback chains | Shared Core | Browser / Client | Engine in core; resolution against live DOM |
| SAFE-05: Session stays local | Browser / Client | API / Backend | Architecture enforced |

## Project Constraints (from CLAUDE.md)

### Required Stack
- TypeScript ^6.0.3 -- primary language for all targets
- Vite ^8.0.12 -- build toolchain (userscript + extension)
- pnpm -- package manager for workspace monorepo
- Express ^5.2.0 -- HTTP API for time sync
- ntp-time-sync ^0.5.0 -- server-side NTP calibration
- Vitest -- test framework (current: 4.1.6)
- express-rate-limit -- rate limiting (current: 8.5.1)

### Forbidden
- No Puppeteer, Playwright, Selenium, or any headless browser
- No UI frameworks (React, Vue, Svelte) for core logic
- No NTP over UDP from browser
- No Tampermonkey-only APIs without fallbacks
- No setTimeout/setInterval for timing -- use performance.now() + requestAnimationFrame
- No CJS modules -- ESM-only ("type": "module")

### Architectural Rules
- All Taobao interaction stays in user's local browser
- Time server is stateless and authentication-free
- Core library must be platform-agnostic
- Time server does NOT depend on packages/core (D-04)

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| TypeScript | 6.0.3 | Type-safe development | Latest stable; full ESM support [VERIFIED: npm] |
| Node.js | 24.14.1 (LTS) | Runtime for time-server + tests | Installed; native fetch, ESM, dgram [VERIFIED: local] |
| pnpm | 11.1.1 | Workspace monorepo | Required by vite-plugin-monkey; workspace:* [VERIFIED: local] |
| Express | 5.2.1 | HTTP API | Native Promise support in Express 5 [VERIFIED: npm] |
| ntp-time-sync | 0.5.0 | NTP calibration | Singleton pools NTP servers, caches offset [VERIFIED: npm] |
| Vitest | 4.1.6 | Test framework | Vite-native, TS out of box [VERIFIED: npm] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| express-rate-limit | 8.5.1 | Rate limiting | 60 req/min per IP (D-08) [VERIFIED: npm] |
| Vite | 8.0.12 | Build toolchain | Core lib bundling [VERIFIED: npm] |
| tsx | latest | TS execution | Dev-mode time-server run [ASSUMED] |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Express 5 | Node built-in http | Express saves boilerplate for error handling, JSON, CORS |
| ntp-time-sync (server) | Direct Taobao API from browser | Server proxies, avoids CORS and rate-limiting |
| Vitest 4 | Jest | Vite-native, zero-config TS, faster (D-14) |

Installation:
  pnpm init (root)
  cd packages/time-server && pnpm add express@^5.2.1 ntp-time-sync@^0.5.0 express-rate-limit@^8.5.1 && pnpm add -D typescript@^6.0.3 @types/express @types/node tsx vitest@^4.1.6
  cd packages/core && pnpm add -D typescript@^6.0.3 vitest@^4.1.6 vite@^8.0.12

Version verification (all confirmed npm registry 2026-05-12):
- Express 5.2.1 (^5.2.0 spec; patch increment)
- ntp-time-sync 0.5.0 (exact match)
- express-rate-limit 8.5.1 (current)
- Vitest 4.1.6 (current)
- TypeScript 6.0.3 (exact match)
- Vite 8.0.12 (exact match)
- vite-plugin-monkey 8.0.5 (Phase 2), @crxjs/vite-plugin 2.4.0 (Phase 3)

## Architecture Patterns

### System Architecture

```
External                    Time Sync Server (API/Backend)
+------------------+       +---------------------------+
| api.m.taobao.com |--HTTP-| taobao-time.ts -> parse   |
| getTimestamp     |       | compensator.ts -> offset  |
+------------------+       | cache.ts (1s TTL)        |
                           | index.ts                 |
+------------------+       |   GET /api/time          |
| pool.ntp.org     |--UDP--|     {unix,iso,precision} |
| (port 123)       |       |   GET /api/sync {t1,t2}  |
+------------------+       |   rate-limit: 60/min     |
                           |   503 on failure         |
                           +---------------------------+
                                     ^
Client (Phase 2+)        HTTP GET    |
+------------------+     /api/time   |
| Browser          |-----+           |
+------------------+

Shared Core Library (built, not deployed)
+==================================+
| @taobao-snipe/core              |
|   errors.ts (SnipeError base)   |
|   time.ts (performance.now())   |
|   checkout-fsm.ts (typed FSM)   |
|   selectors.ts (3-level engine) |
|   anti-detect.ts (webdriver,    |
|     click trajectory)           |
|   interfaces.ts (IStorage, etc) |
|   selectors/selectors-v1.json   |
+==================================+
```

Time sync data flow:
1. Server startup: fetch from api.m.taobao.com -> parse data.t (13-digit ms)
2. Query NTP via ntp-time-sync singleton -> obtain offset
3. Compute compensatedTime = taobaoTime + ntpOffset
4. Cache with 1s TTL
5. Background refresh every 60s (D-06)
6. GET /api/time returns cached result
7. On failure: HTTP 503 (D-07)

### Project Structure
```
taobao-snipe/
+-- pnpm-workspace.yaml
+-- package.json (root)
+-- tsconfig.json (root, shared)
+-- vitest.config.ts (root, test.projects)
+-- .gitignore
+-- packages/
    +-- core/
    |   +-- src/
    |   |   +-- index.ts (barrel, D-13)
    |   |   +-- errors.ts (D-16)
    |   |   +-- time.ts (TIME-04)
    |   |   +-- checkout-fsm.ts
    |   |   +-- selectors.ts (SAFE-03)
    |   |   +-- anti-detect.ts (SAFE-01, SAFE-02)
    |   |   +-- interfaces.ts
    |   |   +-- selectors/selectors-v1.json (D-09)
    |   +-- __tests__/
    |   +-- package.json ("type": "module")
    |   +-- tsconfig.json
    |   +-- vitest.config.ts
    +-- time-server/
    |   +-- src/
    |   |   +-- index.ts (Express 5)
    |   |   +-- taobao-time.ts
    |   |   +-- ntp-sync.ts
    |   |   +-- compensator.ts
    |   |   +-- cache.ts
    |   +-- __tests__/
    |   +-- package.json ("type": "module")
    |   +-- tsconfig.json
    |   +-- vitest.config.ts
    +-- userscript/ (Phase 2 scaffold)
    +-- extension/ (Phase 3 scaffold)
```

### Pattern 1: NTP Compensated Time Proxy
Uses 4-timestamp NTP algorithm (RFC 5905):
- T1=client transmit, T2=server receive, T3=server respond, T4=client receive
- offset = ((T2-T1)+(T3-T4))/2
- delay = (T4-T1)-(T3-T2)

ntp-time-sync handles multi-sample UDP. Server applies offset to Taobao timestamp.

```typescript
// time-server/src/compensator.ts [CITED: ntp-time-sync docs, NTP RFC 5905]
import { NtpTimeSync } from 'ntp-time-sync';

export async function getCompensatedTime(taobaoTimestampMs: number) {
  const ntp = NtpTimeSync.getInstance();
  const { offset } = await ntp.getTime();
  return {
    unix: taobaoTimestampMs + offset,
    iso: new Date(taobaoTimestampMs + offset).toISOString(),
    precision: Math.abs(offset),
  };
}
```

### Pattern 2: TypeScript FSM with Discriminated Unions
States as string literal types; transitions in Record<S, Partial<Record<E, S>>>.

```typescript
// packages/core/src/checkout-fsm.ts [CITED: ARCHITECTURE.md, TS discriminated unions]
export type CheckoutState =
  | 'IDLE' | 'READY' | 'SELECTING' | 'CHECKOUT' | 'CONFIRM'
  | 'SUCCESS' | 'FAILED_CAPTCHA' | 'FAILED_RISK_CONTROL'
  | 'FAILED_NETWORK' | 'FAILED_TIMEOUT';

export type CheckoutEvent =
  | 'TIME_REACHED' | 'ITEMS_SELECTED' | 'CHECKOUT_CLICKED'
  | 'CONFIRM_PAGE_LOADED' | 'ORDER_SUBMITTED'
  | 'ERROR_TIMEOUT' | 'ERROR_CAPTCHA' | 'ERROR_RISK_CONTROL' | 'ERROR_NETWORK';

export const defaultTransitions: Record<CheckoutState, Partial<Record<CheckoutEvent, CheckoutState>>> = {
  IDLE:    { TIME_REACHED: 'SELECTING' },
  READY:   { TIME_REACHED: 'SELECTING' },
  SELECTING: { ITEMS_SELECTED: 'CHECKOUT', ERROR_TIMEOUT: 'FAILED_TIMEOUT' },
  CHECKOUT:  { CHECKOUT_CLICKED: 'CONFIRM', ERROR_TIMEOUT: 'FAILED_TIMEOUT' },
  CONFIRM:   { ORDER_SUBMITTED: 'SUCCESS', ERROR_CAPTCHA: 'FAILED_CAPTCHA' },
  SUCCESS: {},
  FAILED_CAPTCHA: {},
  FAILED_RISK_CONTROL: {},
  FAILED_NETWORK: {},
  FAILED_TIMEOUT: {},
};
```

### Pattern 3: Versioned Selector Config (3-Level Fallback)
Selectors in versioned JSON, resolved: data-attributes -> text -> partial class match.

```json
{
  "version": "1",
  "pages": {
    "cart": {
      "checkoutButton": {
        "selectors": ["[data-spm='checkout']", "text:结算"],
        "type": "click", "timeout": 5000
      }
    },
    "orderConfirm": {
      "submitOrderButton": {
        "selectors": ["[data-spm='submit']", "text:提交订单", "[class*='submit-btn']"],
        "type": "click", "timeout": 5000
      }
    }
  }
}
```
[CITED: D-09, D-10, D-11, D-12]

### Pattern 4: Vitest 4 Monorepo Config
Root vitest.config.ts:
```typescript
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { projects: ['packages/*'], passWithNoTests: true },
});
```
Per-package (packages/core/vitest.config.ts):
```typescript
import { defineProject } from 'vitest/config';
export default defineProject({
  test: { include: ['__tests__/**/*.test.ts'], environment: 'node' },
});
```
[VERIFIED: Vitest 4 docs -- test.projects replaces deprecated workspace]

### Anti-Patterns to Avoid
- Hardcoded CSS selectors -- use versioned JSON config (D-09, D-11)
- Circular workspace deps -- time-server NOT on core (D-04)
- Mixed CJS/ESM -- all packages "type": "module" (D-15)
- vitest.workspace file -- deprecated, use test.projects [VERIFIED: Vitest 4]
- express-rate-limit max option -- deprecated, use limit (v8+)
- Stale cache fallback -- D-07 requires 503, no stale data
- TypeScript paths for cross-package -- use workspace:* in package.json

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| NTP UDP client | Custom dgram socket code | ntp-time-sync ^0.5.0 | Multi-server queries, outlier removal, RFC 5905 compliance |
| HTTP rate limiting | Custom token bucket | express-rate-limit ^8.5.1 | Draft-8 headers, IPv6 subnet, configurable keys |
| Error hierarchy | Manual boilerplate | TS Error subclass + code | D-16 pattern; ~10 lines per class |
| State machine runtime | Custom event loop | Hand-rolled lookup table | FSM is simple transitions; XState adds 15KB+ |
| JSON config validation | Manual checks | TS interface assertion | MVP; consider zod in Phase 2 if config grows |

**Key insight:** NTP is the most dangerous to hand-roll. RFC 5905 is 60+ pages. ntp-time-sync condenses it to a singleton API. A custom NTP client would require 200+ lines of dgram handling with subtle timing bugs.

## Common Pitfalls

### Pitfall 1: Taobao Timestamp API Rate Limiting
**Risk:** api.m.taobao.com is not an official public API. Community reports 2025: increased anti-bot measures.
**Mitigation:** Poll max every 60s (D-06). Realistic User-Agent header. Exponential backoff on failure. Cache 60s. Return 503 on failure (D-07) -- no stale cache. [CITED: D-06, D-07]

### Pitfall 2: ntp-time-sync UDP Port 123 Blocked
**Risk:** Firewalls/cloud platforms block UDP port 123. Railway/Fly.io free tier may restrict outbound UDP. [ASSUMED]
**Mitigation:** try/catch wrapper on ntp-time-sync init. Fall back to Taobao timestamp only (degraded precision). Document limitation.

### Pitfall 3: Express 5 Response Timing Inaccuracy
**Risk:** Middleware ordering causes timestamp recorded too early, inflating precision.
**Mitigation:** Register time routes BEFORE compression/logging middleware. Record timestamp as last operation before res.json(). For /api/sync: record t2 early, t3 late.

### Pitfall 4: Vitest 4 test.projects Migration
**Risk:** vitest.workspace.ts causes failures in Vitest 4.x.
**Mitigation:** Root vitest.config.ts with test.projects. defineProject() per package. [VERIFIED: Vitest 4 official docs]

### Pitfall 5: ESM/CJS Interop in Monorepo
**Risk:** require() in "type":"module" package; CJS dependency breaks imports.
**Mitigation:** Set "type":"module" everywhere (D-15). Test ntp-time-sync import early. Use dynamic import() as escape hatch.

## Code Examples

### Taobao Timestamp Fetch
```typescript
// time-server/src/taobao-time.ts [CITED: api.m.taobao.com format, multiple community sources]
const TAOBAO_API = 'http://api.m.taobao.com/rest/api3.do?api=mtop.common.getTimestamp';

export async function fetchTaobaoTime(): Promise<number> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(TAOBAO_API, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36' },
    });
    if (!response.ok) throw new Error('Taobao API returned ' + response.status);
    const json = await response.json() as { data: { t: string } };
    if (!json?.data?.t) throw new Error('Invalid response format');
    return parseInt(json.data.t, 10);
  } finally { clearTimeout(timeout); }
}
```

### Express 5 Time Server with Rate Limiting
```typescript
// time-server/src/index.ts [CITED: Express 5, express-rate-limit v8, D-05 through D-08]
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { fetchTaobaoTime } from './taobao-time.js';
import { getCompensatedTime } from './compensator.js';
import { timeCache } from './cache.js';

const app = express();
const limiter = rateLimit({
  windowMs: 60_000, limit: 60,
  standardHeaders: 'draft-8', legacyHeaders: false,
});
app.use('/api', limiter);

app.get('/api/time', async (_req, res) => {
  const cached = timeCache.get();
  if (cached) return res.json({ ...cached, iso: new Date(cached.unix).toISOString() });
  try {
    const taobaoTime = await fetchTaobaoTime();
    const result = await getCompensatedTime(taobaoTime);
    timeCache.set(result);
    res.json(result);
  } catch (err) {
    res.status(503).json({ error: 'time_unavailable', message: String(err) });
  }
});

async function startBackgroundSync() {
  try { const t = await fetchTaobaoTime(); timeCache.set(await getCompensatedTime(t)); } catch {}
  setInterval(async () => {
    try { const t = await fetchTaobaoTime(); timeCache.set(await getCompensatedTime(t)); }
    catch { timeCache.invalidate(); }
  }, 60_000);
}

app.listen(process.env.PORT ?? 3000, () => { startBackgroundSync(); });
export { app };
```

### Custom Error Hierarchy
```typescript
// core/src/errors.ts [CITED: D-16]
export class SnipeError extends Error {
  public readonly code: string;
  constructor(message: string, code: string) {
    super(message); this.name = 'SnipeError'; this.code = code;
  }
}
export class FSMError extends SnipeError {
  constructor(message: string, public readonly state: string) {
    super(message, 'FSM_ERROR'); this.name = 'FSMError';
  }
}
export class SelectorError extends SnipeError {
  constructor(message: string, public readonly selectorPath: string) {
    super(message, 'SELECTOR_ERROR'); this.name = 'SelectorError';
  }
}
export class TimeSyncError extends SnipeError {
  constructor(message: string, public readonly precision: number) {
    super(message, 'TIME_SYNC_ERROR'); this.name = 'TimeSyncError';
  }
}
```

### Core Library Barrel Export
```typescript
// core/src/index.ts [CITED: D-13]
export { SnipeError, FSMError, SelectorError, TimeSyncError } from './errors.js';
export { createFSM, type CheckoutState, type CheckoutEvent } from './checkout-fsm.js';
export { resolveSelector, loadSelectorConfig } from './selectors.js';
export { patchNavigatorWebdriver, generateClickTrajectory } from './anti-detect.js';
export { createMonotonicTimer, type TimerHandle } from './time.js';
export type { IStorage, INetwork, INotification } from './interfaces.js';
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| vitest.workspace + defineWorkspace | vitest.config.ts + test.projects + defineProject | Vitest 3.2 (Jun 2025) | Removed in Vitest 4 [VERIFIED] |
| express-rate-limit max | limit | v8.0.0 | max deprecated [VERIFIED] |
| ntp-time-sync per-request | Singleton getInstance() | Always the pattern | Avoids packet storms [VERIFIED] |
| Direct browser Taobao API | Time server proxy | Architecture | Avoids CORS, rate-limiting |
| Hardcoded selectors | Versioned JSON (D-09) | Phase 1 design | Out-of-band updates |

**Deprecated/outdated:**
- vitest.workspace.ts / defineWorkspace() -- removed in Vitest 4, use test.projects
- express-rate-limit max property -- use limit (v8+)
- express-rate-limit standardHeaders: true -- use 'draft-8' string (v8+)
- environmentMatchGlobs in Vitest -- deprecated, use test.projects inline configs

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | ntp-time-sync 0.5.0 works with Node.js 24.14.1 | Standard Stack | Need fork ntp-time-sync-zerob13 for Node 22+ compat |
| A2 | api.m.taobao.com accessible May 2026 with documented format | Architecture / Pitfalls | Pure NTP fallback; precision degrades without Taobao cross-reference |
| A3 | Express 5.2.1 API-compatible with 5.2.0 | Standard Stack | Patch version; low risk of behavioral change |
| A4 | Railway/Fly.io free tier supports outbound UDP | Environment | Need alternative host; fall back to HTTP-only time source |
| A5 | pnpm workspace:* resolves with Vite/Vitest without extra config | Architecture | Need explicit resolve.alias or tsconfig paths mapping |
| A6 | FSM states from ARCHITECTURE.md correct for v1 MVP | Architecture | FSM redesign needed if checkout flow differs from expected |
| A7 | moduleResolution: bundler handles ESM .js imports | Architecture | Switch to moduleResolution: node16 or nodenext |
| A8 | ntp-time-sync CJS importable from ESM via TS default import | Code Examples | Use createRequire or dynamic import() wrapper |

## Open Questions

1. **api.m.taobao.com stability May 2026?** Community 2025 reports of increased rate-limiting. Use 5s timeout + retry + NTP-only plan B.
2. **ntp-time-sync + Node 24 compat?** Node 22 confirmed by fork; Node 24 unknown. Test immediately.
3. **Deployment target?** Railway or Fly.io mentioned. Decide after local testing passes.
4. **Selector values for selectors-v1.json?** Use PLACEHOLDER selectors in Phase 1; live extraction in Phase 2 (STATE.md blocker).
5. **ntp-time-sync CJS/ESM format?** Likely CJS (no "type" field in package.json). Test import immediately.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | All packages | Yes | 24.14.1 | -- |
| npm | Package management | Yes | 11.11.0 | -- |
| pnpm | Workspace monorepo | Yes | 11.1.1 | -- |
| curl | API testing | Yes | 8.19.0 | -- |
| git | Version control | Yes | (mingw64) | -- |
| Docker | Container (optional) | No | -- | tsx direct run |
| Python | Not used in Phase 1 | Yes | 3.14.2 | -- |

**Missing with no fallback:** None -- all required tools available.
**Missing with fallback:** Docker -- not needed; run with `tsx packages/time-server/src/index.ts`.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.6 |
| Config file | Root: vitest.config.ts, Per-package: packages/*/vitest.config.ts (Wave 0) |
| Quick run | pnpm vitest run --project=core --project=time-server |
| Full suite | pnpm vitest run |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Command | File Exists? |
|--------|----------|-----------|---------|-------------|
| TIME-01 | GET /api/time returns {unix, iso, precision} | integration | time-server/__tests__/index.test.ts | No (Wave 0) |
| TIME-02 | NTP offset converges within 100ms | integration | time-server/__tests__/compensator.test.ts | No (Wave 0) |
| TIME-04 | performance.now() monotonic timer | unit | core/__tests__/time.test.ts | No (Wave 0) |
| SAFE-01 | navigator.webdriver masked | unit | core/__tests__/anti-detect.test.ts | No (Wave 0) |
| SAFE-02 | Randomized click trajectories | unit | core/__tests__/anti-detect.test.ts | No (Wave 0) |
| SAFE-03 | 3-level fallback resolution | unit | core/__tests__/selectors.test.ts | No (Wave 0) |
| SAFE-05 | Server stateless, no auth, no logging | integration | time-server/__tests__/index.test.ts | No (Wave 0) |

### Sampling Rate
- Per task commit: pnpm vitest run --project=core --project=time-server
- Per wave merge: pnpm vitest run (full suite)
- Phase gate: Full suite green before /gsd-verify-work

### Wave 0 Gaps
- [ ] packages/time-server/__tests__/index.test.ts -- TIME-01, SAFE-05
- [ ] packages/time-server/__tests__/compensator.test.ts -- TIME-02
- [ ] packages/core/__tests__/time.test.ts -- TIME-04
- [ ] packages/core/__tests__/anti-detect.test.ts -- SAFE-01, SAFE-02
- [ ] packages/core/__tests__/selectors.test.ts -- SAFE-03
- [ ] packages/core/__tests__/checkout-fsm.test.ts -- Success Criterion 3
- [ ] packages/core/__tests__/errors.test.ts -- D-16
- [ ] Root vitest.config.ts -- framework config
- [ ] pnpm install -- create workspace scaffolds

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | No auth (D-08) |
| V3 Session Management | No | Browser-side (Phase 2+) |
| V4 Access Control | No | Single public endpoint |
| V5 Input Validation | Yes (low) | Rate limiting; no body parsing; suppress stack traces |
| V6 Cryptography | No | HTTPS at platform level |

### Known Threat Patterns
| Pattern | STRIDE | Mitigation |
|---------|--------|------------|
| DDoS polling | Denial of Service | Rate limit 60/min/IP |
| Timing attack | Info Disclosure | Timing variance is a feature |
| Stack trace leak | Info Disclosure | NODE_ENV=production; explicit messages |
| DNS rebinding | Spoofing | Platform handles |
| Request smuggling | Tampering | No body parser for GET-only |

## Sources

### Primary (HIGH confidence)
- ntp-time-sync npm registry v0.5.0 -- API: singleton getInstance(), getTime() returns {now, offset} [VERIFIED: npm]
- express-rate-limit v8 docs (mintlify.app) -- rateLimit({windowMs, limit, standardHeaders, legacyHeaders}) [CITED: official]
- Vitest 4 docs (vitest.dev) -- test.projects, defineProject() [VERIFIED: official]
- TypeScript 6.0.3, Express 5.2.1, Vite 8.0.12 npm registry [VERIFIED: npm]
- NTP RFC 5905 4-timestamp algorithm: offset = ((T2-T1)+(T3-T4))/2 [CITED: standard]
- Taobao API: GET api.m.taobao.com/rest/api3.do?api=mtop.common.getTimestamp [CITED: CSDN, GitHub, 52pojie]

### Secondary (MEDIUM confidence)
- .planning/research/ARCHITECTURE.md [CITED: project]
- .planning/research/PITFALLS.md [CITED: project]
- .planning/research/STACK.md [CITED: project]
- .planning/ROADMAP.md [CITED: project]
- 01-CONTEXT.md (D-01 through D-16) [CITED: project]
- CLAUDE.md [CITED: project]

### Tertiary (LOW confidence)
- Railway/Fly.io free tier UDP support [ASSUMED]
- ntp-time-sync Node 24 compatibility [ASSUMED]
- Taobao API May 2026 accessibility [ASSUMED]
- ntp-time-sync CJS/ESM module format [ASSUMED]

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (all versions verified npm registry 2026-05-12)
- Architecture: HIGH (grounded in D-01 through D-16 + verified library APIs)
- Pitfalls: HIGH (from PITFALLS.md research + Phase 1-specific additions)

**Research date:** 2026-05-12
**Valid until:** 2026-06-12 (30 days; stack stable, Taobao API warrants periodic recheck)
