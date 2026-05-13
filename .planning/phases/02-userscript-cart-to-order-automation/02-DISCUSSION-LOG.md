# Phase 2: Userscript - Cart-to-Order Automation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.

**Date:** 2026-05-13
**Phase:** 02-userscript-cart-to-order-automation
**Areas discussed:** 浮动面板设计, 配置体验, 倒计时展示, 前置校验仪表盘

---

## 浮动面板设计 (Floating Panel Design)

### Panel Position
| Option | Description | Selected |
|--------|-------------|----------|
| 右下角悬浮 | 右下角固定定位，不遮挡主要内容 | ✓ |
| 右侧边栏 | 固定侧边栏，可能与淘宝UI冲突 | |
| 顶部条 | 顶部横条，可能被导航遮挡 | |

### Panel Interaction
| Option | Description | Selected |
|--------|-------------|----------|
| 可拖拽 + 可最小化 | 拖动+最小化为图标，最灵活 | ✓ |
| 仅可最小化 | 固定位置可折叠 | |
| 始终可见 | 无拖拽/最小化 | |

### Panel Style
| Option | Description | Selected |
|--------|-------------|----------|
| 暗色半透明 | 深色玻璃效果，科技感 | ✓ |
| 浅色极简 | 融入淘宝风格 | |
| 亮色醒目 | 高可见度 | |

### Panel Persistence
| Option | Description | Selected |
|--------|-------------|----------|
| 记住所有状态 | 位置+最小化+配置全持久化 | ✓ |
| 仅记住配置 | 位置和最小化每次重置 | |
| 不持久化 | 全临时 | |

### Panel Size
| Option | Description | Selected |
|--------|-------------|----------|
| 标准 380x300px | 信息量和遮挡平衡 | ✓ |
| 紧凑 320x200px | 最小遮挡 | |
| 宽大 450x400px | 信息一览 | |

### Content Organization
| Option | Description | Selected |
|--------|-------------|----------|
| 单视图模式 | 折叠/展开切换 | ✓ |
| Tab 切换 | 多标签页 | |
| 多面板模式 | 分开独立窗口 | |

### Visibility Scope
| Option | Description | Selected |
|--------|-------------|----------|
| 仅购物车页面 | cart.taobao.com | ✓ |
| 购物车+确认页 | 全流程 | |
| 所有匹配页面 | @match全部 | |

### Panel Animation
| Option | Description | Selected |
|--------|-------------|----------|
| 轻量过渡 | 200-300ms CSS transition | ✓ |
| 无动画 | 直接切换 | |
| 丰富动画 | 弹性缓出等 | |

### Minimized State
| Option | Description | Selected |
|--------|-------------|----------|
| 小圆形图标 | 48px圆形浮动按钮 | ✓ |
| 顶部小横条 | 40px横条 | |
| 完全隐藏 | 需TM菜单重新打开 | |

### z-index
| Option | Description | Selected |
|--------|-------------|----------|
| 最高层级 | 2147483647 | ✓ |
| 较高层级 | 999999 | |
| 适中层 | 9999 | |

### First Install Behavior
| Option | Description | Selected |
|--------|-------------|----------|
| 展开+引导提示 | 首次展开显示使用指引 | ✓ |
| 最小化 | 低调出现 | |
| 展开无引导 | 无引导文字 | |

### Header Bar
| Option | Description | Selected |
|--------|-------------|----------|
| 图标+标题+最小化 | "抢购助手"标题栏 | ✓ |
| 仅最小化按钮 | 无标题 | |
| 无标题栏 | 全内容空间 | |

### Status Indicator
| Option | Description | Selected |
|--------|-------------|----------|
| 状态指示灯 | 绿/黄/红圆点 | ✓ |
| 整面板变色 | 背景色随状态变 | |
| 纯文字状态 | 无颜色编码 | |

### Trigger Mode
| Option | Description | Selected |
|--------|-------------|----------|
| 全自动 | 倒计时归零自动触发 | ✓ |
| 半自动确认 | 提前弹出确认 | |
| 手动触发 | 手动点击 | |

### Border Treatment
| Option | Description | Selected |
|--------|-------------|----------|
| 发光边框+深阴影 | 浮起感 | ✓ |
| 仅阴影 | 无边框 | |
| 硬边框 | 1px实线 | |

### Sound Alert
| Option | Description | Selected |
|--------|-------------|----------|
| 仅结果提示音 | 成功/失败时播放 | ✓ |
| 倒计时+结果 | 滴答+结果 | |
| 无声音 | 纯视觉 | |

### Stop Button
| Option | Description | Selected |
|--------|-------------|----------|
| 有停止按钮 | 始终可见红色停止按钮 | ✓ |
| 仅在倒计时阶段 | 最后阶段出现 | |
| 无停止按钮 | 不支持中止 | |

---

## 配置体验 (Configuration UX)

### SKU Input
| Option | Description | Selected |
|--------|-------------|----------|
| 两者都支持 | 购物车检测+手动输入 | ✓ |
| 文本输入框 | 仅手动 | |
| 购物车列表选择 | 仅检测 | |

### Quantity
| Option | Description | Selected |
|--------|-------------|----------|
| 数字输入框 | 直接输入1-99 | ✓ |
| 下拉选择 | 1-5 | |
| 加减按钮 | +/-调整 | |

### Time Setting
| Option | Description | Selected |
|--------|-------------|----------|
| 日期+时间选择器 | 精度到毫秒 | ✓ |
| 倒计时设置 | 相对时间 | |
| 仅时分秒 | 默认当天 | |

### Validation
| Option | Description | Selected |
|--------|-------------|----------|
| 即时校验+红色提示 | 输入立即校验 | ✓ |
| 保存时校验 | 批量校验 | |
| 仅前端校验 | 基本格式 | |

### Saving
| Option | Description | Selected |
|--------|-------------|----------|
| 自动保存 | GM_setValue 即时 | ✓ |
| 手动保存按钮 | 点击保存 | |
| 两者兼有 | 草稿+确认 | |

### Presets
| Option | Description | Selected |
|--------|-------------|----------|
| 不需要 | V1单配置 | ✓ |
| 简单预设 | 最多3套 | |

---

## 倒计时展示 (Countdown Display)

### Precision
| Option | Description | Selected |
|--------|-------------|----------|
| 毫秒级 | HH:MM:SS.ms | ✓ |
| 百分之一秒 | HH:MM:SS.cs | |
| 秒级 | HH:MM:SS | |

### Threshold Colors
| Option | Description | Selected |
|--------|-------------|----------|
| 三阶段变色 | >1min白→<1min黄→<10s红 | ✓ |
| 两阶段变色 | >30s正常→<30s红 | |
| 单色 | 同色 | |

### Zero Moment
| Option | Description | Selected |
|--------|-------------|----------|
| 闪烁+状态切换 | 闪白/绿→"抢购中..." | ✓ |
| 静默切换 | 平滑切换 | |
| 全屏闪烁 | 全屏光效 | |

### Typography
| Option | Description | Selected |
|--------|-------------|----------|
| 等宽大号数字 | 28-32px Consolas | ✓ |
| 可变宽大号 | 系统默认 | |
| 小号紧凑 | 14-16px | |

### Target Time Display
| Option | Description | Selected |
|--------|-------------|----------|
| 显示目标时间 | 倒计时上方显示 | ✓ |
| 仅倒计时 | 不显示 | |
| 状态切换 | 折叠显/展开隐 | |

### Sync Precision
| Option | Description | Selected |
|--------|-------------|----------|
| 小字精度标签 | "同步精度 ±32ms" | ✓ |
| 状态图标 | 绿/黄图标 | |
| 不显示 | 不展示 | |

---

## 前置校验仪表盘 (Pre-flight Dashboard)

### Display Mode
| Option | Description | Selected |
|--------|-------------|----------|
| 面板内展开详情 | 自动展开显示结果 | ✓ |
| 弹窗/模态框 | 独立窗口 | |
| 仅状态灯 | 仅指示灯 | |

### Check Items
| Option | Description | Selected |
|--------|-------------|----------|
| 四项全部 | 登录+同步+选择器+商品 | ✓ |
| 仅三项 | 登录+同步+选择器 | |
| 简化两项 | 系统+商品 | |

### Failure Handling
| Option | Description | Selected |
|--------|-------------|----------|
| 明确警告+不阻止 | 红色警告但不中断 | ✓ |
| 阻止抢购 | 失败阻止 | |
| 静默记录 | 仅日志 | |

### Check Timing
| Option | Description | Selected |
|--------|-------------|----------|
| T-5min+持续更新 | 首次5分钟前，每30s刷新 | ✓ |
| 仅T-5分钟 | 一次检查 | |
| T-5min+T-1min | 两个时间点 | |

### Detail Level
| Option | Description | Selected |
|--------|-------------|----------|
| 展开查看详情 | 默认简略，点击展开 | ✓ |
| 始终显示详情 | 完整诊断 | |
| 仅显示状态 | 仅通过/失败 | |

---

## Claude's Discretion
No areas deferred to Claude — all decisions captured with user input.

## Deferred Ideas
None — discussion stayed within phase scope.
