# Walking Skeleton -- TaoBao Snipe Helper

**Phase:** 1
**Generated:** 2026-05-12

## Capability Proven End-to-End

A developer runs the monorepo build, starts the time server, and receives compensated Taobao server time from GET /api/time. Core library modules are importable via barrel export and all Vitest tests pass.

## Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Monorepo tool | pnpm workspaces (flat packages/*) | Required by vite-plugin-monkey scaffolding |
| Language | TypeScript 6.0.3 (ESM-only) | Full GM API types; ESM-only avoids dual-package hazard |
| Build toolchain | Vite 8.0.12 | Both vite-plugin-monkey and @crxjs/vite-plugin are Vite-native |
| Testing | Vitest | Zero-config TS; shared vitest.workspace.ts |
| Time server | Express 5.2.0 + ntp-time-sync 0.5.0 | Minimal boilerplate; multi-server NTP |
| Rate limiting | express-rate-limit 60 req/min | Stateless design needs no auth |
| Directory layout | Flat packages/ (core, userscript, extension, time-server) | One npm package per deployable; D-01 |
| Error strategy | SnipeError -> FSMError, SelectorError, TimeSyncError | Each carries error code; D-16 |
| Selector config | Versioned JSON bundled at build time | D-09, D-10; Phase 2 populates real selectors |

## Stack Touched in Phase 1

- [x] Project scaffold -- pnpm workspaces, root tsconfig.json (D-01, D-02, D-03)
- [x] Build -- pnpm -r build compiles all 4 packages
- [x] Test runner -- vitest.workspace.ts
- [x] Time server -- GET /api/time (TIME-01, TIME-02)
- [x] Core library -- barrel export (D-13)

## Out of Scope (Deferred to Later Slices)

- Real Taobao DOM selectors -- placeholder structure; Phase 2
- Userscript build -- Phase 2
- Chrome Extension build -- Phase 3
- Payment automation -- Phase 4
- Server deployment -- Phase 2

## Subsequent Slice Plan

- Phase 2: Tampermonkey userscript
- Phase 3: Chrome Extension
- Phase 4: Payment automation
