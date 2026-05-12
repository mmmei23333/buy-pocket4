<!-- GSD:project-start source:PROJECT.md -->
## Project

**淘宝抢购助手 (Taobao Snipe Helper)**

一个浏览器端自动化抢购工具，帮助用户在淘宝新品首发时从购物车毫秒级完成下单并自动付款。以 Tampermonkey 脚本为核心形态，同时提供 Chrome 插件打包版本，方便分享给朋友使用。配合轻量级时间同步服务，实现与淘宝服务器时间的精准对齐。

**Core Value:** 在商品开抢瞬间完成下单并支付——如果抢不过手动用户，这个工具就没有存在的意义。

### Constraints

- **技术栈**: JavaScript（Tampermonkey 脚本 + Chrome Extension） + 轻量 Node.js 时间服务
- **精度要求**: 毫秒级时间同步，误差需控制在 50ms 以内
- **支付**: 必须支持自动支付完成，不能停留在待付款状态
- **分发**: 同时产出油猴脚本和 Chrome 插件两种形态
- **安全**: 用户淘宝账号密码不经过第三方，所有操作在用户本地浏览器完成
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Recommended Stack
### Core Technologies
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| TypeScript | ^6.0.3 | Primary language for all targets | Type safety for complex DOM interaction logic; vite-plugin-monkey provides full GM API type definitions via triple-slash references; catches selector and async flow bugs at compile time |
| Vite | ^8.0.12 | Build toolchain for both userscript and extension | Industry-standard bundler in 2025-2026; HMR in dev mode dramatically accelerates DOM manipulation debugging; both vite-plugin-monkey and @crxjs/vite-plugin are Vite-native |
| vite-plugin-monkey | ^8.0.5 | Userscript build engine | Automatically injects @name/@match/@grant metadata headers; smart @grant detection scans bundle for used GM APIs; generates .user.js with HMR dev server; supports TypeScript, CSS modules, and external CDN @require dependencies; 14 scaffold templates via create-monkey |
| @crxjs/vite-plugin | ^2.4.0 | Chrome Extension build engine (Manifest V3) | Converts same Vite output into a valid MV3 Chrome Extension; auto-generates manifest.json; handles service worker, content scripts, and popup bundling; proven in production dual-output projects |
| Node.js | 22 LTS | Runtime for time-sync microservice | Stable LTS; native fetch API eliminates need for node-fetch; mature dgram module for raw UDP NTP queries if needed; widely deployed on free tiers |
### Supporting Libraries
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| ntp-time-sync | ^0.5.0 | Server-side NTP time calibration | Singleton queries multiple NTP pool servers in parallel, caches offset; returns { now, offset }; used by the Node.js time sync service |
| Express | ^5.2.0 | Lightweight HTTP API for time sync | Minimal boilerplate for GET /time endpoint; Express 5 is current stable with native Promise support |
| crx3 | ^2.0.0 | Chrome .crx packaging | Packs built extension directory into .crx file for drag-and-drop install |
| GM_fetch | ^0.1.0 | fetch wrapper over GM_xmlhttpRequest | Optional; lets userscript use standard fetch syntax while leveraging GM cross-origin capabilities |
### Browser APIs (baked into targets)
| API | Available In | Purpose |
|-----|-------------|---------|
| GM_xmlhttpRequest / GM.xmlHttpRequest | Tampermonkey/Violentmonkey | Cross-origin HTTP requests to Taobao timestamp API without CORS issues |
| GM_setValue / GM_getValue | Tampermonkey/Violentmonkey | Persistent KV storage for user config (SKU, quantity, payment method) |
| GM_addStyle | Tampermonkey/Violentmonkey | Inject floating control panel CSS into Taobao pages |
| GM_notification | Tampermonkey/Violentmonkey | Desktop notification for snipe result (success/failure/captcha) |
| chrome.storage.local | Chrome Extension MV3 | Persistent settings (10MB quota, survives Service Worker restarts) |
| chrome.runtime.sendMessage | Chrome Extension MV3 | Communication between content script and Service Worker |
| MutationObserver | All browsers | Watch for dynamically loaded DOM elements; superior to setTimeout polling |
### Development Tools
| Tool | Purpose | Notes |
|------|---------|-------|
| pnpm | Package manager | Required by vite-plugin-monkey scaffolding; strict dependency resolution |
| ESLint + eslint-plugin-userscripts | Userscript metadata validation | Enforces @name, @version, @match fields before GreasyFork upload |
| Prettier | Code formatting | Consistent style across shared codebase |
| Chrome DevTools + Tampermonkey editor | Browser-side debugging | Source maps for in-DevTools TypeScript debugging |
## Installation
# Userscript project - primary
# Chrome Extension project - secondary
# Time sync microservice
# CRX packaging
## Alternatives Considered
| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| vite-plugin-monkey | WXT (wxt.dev) | WXT better for extension-first projects needing cross-browser. Here userscript is primary. |
| @crxjs/vite-plugin | WXT | WXT has better content script HMR. @crxjs shares Vite config pattern with vite-plugin-monkey. |
| Express 5 | Node built-in http | Express middleware saves boilerplate for this 2-endpoint service. |
| ntp-time-sync (server) | Direct GM_xmlhttpRequest to Taobao | Server approach caches and proxies, avoids rate-limiting Taobao API. |
| Vanilla TypeScript UI | React 19 / Vue 3 | Snipe UI is a floating panel + countdown. Framework adds 30-100KB overhead. |
| MutationObserver | setTimeout polling | Fires exactly when DOM changes, critical for async-loaded cart elements. |
## What NOT to Use
| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Puppeteer / Playwright / Selenium | Headless leaves webdriver traces, requires CDP, runs outside logged-in session | Tampermonkey in real browser session |
| puppeteer-extra / puppeteer-stealth | Patches JS leaks but detection moved to CDP layer. 200K+ events/month in 2025 | No headless browser -- use real Chrome |
| Any UI framework (React, Vue, Svelte) for snipe panel | Framework init time delays MutationObserver setup on document-start | Vanilla TypeScript with createElement |
| NTP over UDP from browser | Browsers cannot send raw UDP. WebRTC wrappers add complexity | HTTP time sync via Node.js backend |
| Tampermonkey-only APIs without fallbacks | GM_* unavailable in extension content scripts | Adapter interface: GM for userscript, chrome.storage+fetch for extension |
| setTimeout/setInterval for timing | Timer drift 10-50ms; min granularity ~4ms | requestAnimationFrame + performance.now() |
## Stack Patterns by Variant
- Use @run-at document-start to install MutationObserver before Taobao JS renders the cart
- Use @grant with GM_xmlhttpRequest, GM_setValue, GM_getValue, GM_addStyle, GM_notification
- Use @connect api.m.taobao.com and @connect your-time-server.com for cross-origin requests
- Use @match https://cart.taobao.com/* and @match https://buy.taobao.com/*
- Use vite-plugin-monkey externalGlobals to keep bundle under 100KB
- Content script injected at document_start into same URL patterns as userscript
- Service Worker handles chrome.alarms for scheduled time sync polling
- chrome.storage.local for config persistence, survives SW lifecycle
- @crxjs/vite-plugin generates manifest from file structure conventions
- Package with crx3 for .crx output
- GET /time returns { unix: number, iso: string } - simple, no auth needed
- GET /sync returns { t1, t2 } for client-side NTP-style offset calculation
- Runs ntp-time-sync singleton on startup, refreshes offset every 60 seconds
- Deploy to Railway or Fly.io free tier, under 1M requests/month
## Architectural Insight: Why Browser-Side Beats Headless
- Real session: User logs in normally. Userscript inherits authenticated session.
- Real fingerprint: Canvas, WebGL, fonts, timezone, language - all genuine, no fakery needed.
- No CDP: Userscript uses standard DOM APIs - click, dispatchEvent, querySelector - indistinguishable from page JS.
- Real mouse: User can interact normally. Script only automates critical checkout at trigger moment.
## Version Compatibility
| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| vite-plugin-monkey ^8.0.5 | vite ^8.0.x | vite-plugin-monkey tracks Vite major versions closely |
| @crxjs/vite-plugin ^2.4.0 | vite ^8.0.x | CRXJS 2.x requires Vite 6+; tested with Vite 8 |
| ntp-time-sync ^0.5.0 | Node.js 18-24 | UDP dgram works across all modern Node versions |
| TypeScript ^6.0.3 | All packages above | TS 6.x is current; no known incompatibilities |
| Express ^5.2.0 | Node.js 18+ | Express 5 drops legacy Node support; requires 18+ |
| crx3 ^2.0.0 | Node.js 18+ | Pure Node.js tool; no runtime dependency conflicts |
## Sources
- vite-plugin-monkey npm registry - verified version 8.0.5 via npm view, 2026-05-12
- vite-plugin-monkey DeepWiki - architecture, build process, template configuration
- create-monkey CLI - scaffolding templates and workflow
- @crxjs/vite-plugin npm registry - verified version 2.4.0
- Voice Over Translation multi-target build - reference architecture for userscript + extension dual output
- ntp-time-sync npm registry - verified version 0.5.0
- ntpsync GitHub - NTP delta computation algorithm
- Tampermonkey official documentation - GM_xmlhttpRequest API reference
- Chrome Extension MV3 storage API - chrome.storage capabilities
- Taobao timestamp API at api.m.taobao.com/rest/api3.do?api=mtop.common.getTimestamp
- WXT framework - v0.20.26 verified via npm; considered alternative
- Security Boulevard anti-detection framework evolution 2025 - CDP vs OS-level evasion
- GreasyFork script 563097 - reference NTP-style time sync in userscript
- GreasyFork script 549937 - reference multi-platform snipe userscript with Taobao selectors
- GitHub YangyangX3/AutoBuyScripts - reference Taobao auto-purchase with selector chains
- 油猴中文网 click事件的反扒思路 - isTrusted and coordinate detection evasion
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->
## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
