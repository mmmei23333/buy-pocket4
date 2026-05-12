# 淘宝抢购助手 (Taobao Snipe Helper)

## What This Is

一个浏览器端自动化抢购工具，帮助用户在淘宝新品首发时从购物车毫秒级完成下单并自动付款。以 Tampermonkey 脚本为核心形态，同时提供 Chrome 插件打包版本，方便分享给朋友使用。配合轻量级时间同步服务，实现与淘宝服务器时间的精准对齐。

## Core Value

在商品开抢瞬间完成下单并支付——如果抢不过手动用户，这个工具就没有存在的意义。

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] 用户能在淘宝购物车页面设置目标商品和购买规格
- [ ] 工具能通过时间同步服务获取淘宝服务器精确时间
- [ ] 在设定的抢购时刻，工具自动完成购物车结算流程
- [ ] 下单成功后自动完成支付（支付宝/花呗/余额宝等）
- [ ] 提供 Tampermonkey 脚本形式，方便一键安装分享
- [ ] 提供 Chrome 扩展打包版本，方便非技术用户安装
- [ ] 抢购结果有明确反馈（成功/失败/风控拦截）

### Out of Scope

- 多账号并发抢购 — 风控风险过高，单账号优先
- 多平台支持（京东/拼多多等）— 先做淘宝，验证流程
- 商品页面直接抢购（非购物车路径）— 购物车路径更稳定、风控更低

## Context

- **使用场景**：淘宝新品首发抢购，竞争激烈到毫秒级别
- **目标用户**：本人 + 朋友（技术用户用油猴脚本，非技术用户用插件包）
- **现有方案痛点**：手动抢购速度不够，经常抢不到
- **技术背景**：需要浏览器端 JS 自动化 + 轻量服务端时间同步
- **风控认知**：了解淘宝存在滑块验证、行为检测等反自动化手段，设计中需要尽可能模拟人类行为

## Constraints

- **技术栈**: JavaScript（Tampermonkey 脚本 + Chrome Extension） + 轻量 Node.js 时间服务
- **精度要求**: 毫秒级时间同步，误差需控制在 50ms 以内
- **支付**: 必须支持自动支付完成，不能停留在待付款状态
- **分发**: 同时产出油猴脚本和 Chrome 插件两种形态
- **安全**: 用户淘宝账号密码不经过第三方，所有操作在用户本地浏览器完成

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| 浏览器端为主 | 直接复用用户已登录的淘宝 Session，避开登录风控 | — Pending |
| 购物车结算路径 | 比商品详情页路径短，风控检测更宽松 | — Pending |
| 油猴脚本 + 插件双形态 | 覆盖技术用户和非技术用户，降低分享门槛 | — Pending |
| 独立时间同步服务 | 毫秒级抢购需要与服务端时间对齐，本地时间不可靠 | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-05-12 after initialization*
