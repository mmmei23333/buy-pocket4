# Requirements: 淘宝抢购助手 (Taobao Snipe Helper)

**Defined:** 2026-05-12
**Core Value:** 在商品开抢瞬间完成下单并支付

## v1 Requirements

### Time Sync (TIME)

- [x] **TIME-01**: 时间同步服务提供 GET /api/time 接口，返回补偿后的淘宝服务器时间（精度目标 <100ms）
- [x] **TIME-02**: 客户端通过多次采样 + NTP 风格四时间戳补偿算法计算本地时钟偏移量
- [ ] **TIME-03**: 客户端在倒计时最后阶段以每秒频率重新同步，维持偏移量精度
- [x] **TIME-04**: 客户端使用 `performance.now()` 单调时钟进行抢购触发计时

### Cart Automation (CART)

- [ ] **CART-01**: 用户可在配置面板中设置目标商品 SKU、数量、期望购买时间
- [ ] **CART-02**: 脚本在购物车页面自动识别并勾选目标商品
- [ ] **CART-03**: 脚本在精确时间点自动触发购物车结算按钮
- [ ] **CART-04**: 脚本在订单确认页面自动提交订单，完成下单流程
- [ ] **CART-05**: 脚本展示抢购结果反馈：成功下单 / 库存不足 / 风控拦截 / 网络错误
- [ ] **CART-06**: 浮动控制面板显示倒计时（毫秒精度）、当前状态和配置入口

### Payment (PAY)

- [ ] **PAY-01**: 下单成功后自动进入支付页面，尝试完成支付
- [ ] **PAY-02**: 支持支付宝免密支付路径（如已开通），自动确认付款
- [ ] **PAY-03**: 支付方式优先级链：免密支付 → 花呗 → 余额宝 → 余额，依次尝试
- [ ] **PAY-04**: 如需手动输入密码或扫码，脚本给出明确提示引导用户操作
- [ ] **PAY-05**: 支付结果明确反馈：已支付 / 待付款 / 支付失败及原因

### Extension Packaging (EXT)

- [ ] **EXT-01**: 提供 Tampermonkey 油猴脚本 (.user.js)，支持一键安装
- [ ] **EXT-02**: 提供 Chrome 扩展 MV3 打包 (.crx/.zip)，非技术用户可安装
- [ ] **EXT-03**: 油猴脚本与 Chrome 扩展共享同一核心代码库（monorepo）
- [ ] **EXT-04**: Chrome 扩展提供 Popup 配置面板，体验与油猴脚本一致

### Safety & Reliability (SAFE)

- [x] **SAFE-01**: 浏览器指纹加固：隐藏 `navigator.webdriver` 等自动化标记
- [x] **SAFE-02**: 人类行为模拟：点击坐标贝塞尔曲线、操作间隔随机化
- [x] **SAFE-03**: DOM 选择器带多级降级链（data-属性 → 文本内容 → 部分类名匹配）
- [ ] **SAFE-04**: 前置校验仪表盘：抢购前 5 分钟检查登录态、选择器有效性、时间同步、支付就绪
- [x] **SAFE-05**: 用户淘宝 Session 和支付信息全程不离开本地浏览器，时间服务器无状态

## v2 Requirements

### Advanced

- **MULTI-01**: 多平台支持（京东、拼多多等）
- **MULTI-02**: 多账号并发抢购
- **PROD-01**: 商品详情页直接抢购路径（非购物车）
- **CAPT-01**: 滑块验证码自动识别与处理
- **UI-01**: 圣杯模式 — 抢购前可白屏显示或显示倒计时覆盖层

## Out of Scope

| Feature | Reason |
|---------|--------|
| 多账号并发抢购 | 风控风险过高，单账号优先 |
| 京东/拼多多等平台 | 先验证淘宝流程，再扩展 |
| 商品详情页直接抢购 | 购物车路径更稳定、风控更低 |
| 滑块验证码自动破解 | 技术上不可靠，检测+提示用户手动处理更合理 |
| 用户凭据云端存储 | 安全红线，所有 Session 保持在本地浏览器 |
| Selenium/Playwright 方案 | 浏览器指纹可检测，命中淘宝登录检测面 |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| TIME-01 | Phase 1 | Complete |
| TIME-02 | Phase 1 | Complete |
| TIME-03 | Phase 2 | Pending |
| TIME-04 | Phase 1 | Complete |
| CART-01 | Phase 2 | Pending |
| CART-02 | Phase 2 | Pending |
| CART-03 | Phase 2 | Pending |
| CART-04 | Phase 2 | Pending |
| CART-05 | Phase 2 | Pending |
| CART-06 | Phase 2 | Pending |
| PAY-01 | Phase 4 | Pending |
| PAY-02 | Phase 4 | Pending |
| PAY-03 | Phase 4 | Pending |
| PAY-04 | Phase 4 | Pending |
| PAY-05 | Phase 4 | Pending |
| EXT-01 | Phase 2 | Pending |
| EXT-02 | Phase 3 | Pending |
| EXT-03 | Phase 3 | Pending |
| EXT-04 | Phase 3 | Pending |
| SAFE-01 | Phase 1 | Complete |
| SAFE-02 | Phase 1 | Complete |
| SAFE-03 | Phase 1 | Complete |
| SAFE-04 | Phase 2 | Pending |
| SAFE-05 | Phase 1 | Complete |

**Coverage:**
- v1 requirements: 24 total
- Mapped to phases: 24
- Unmapped: 0

---
*Requirements defined: 2026-05-12*
*Last updated: 2026-05-12 after roadmap creation*