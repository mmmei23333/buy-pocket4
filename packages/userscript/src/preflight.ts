/**
 * Pre-flight dashboard module (SAFE-04).
 * Renders 4 checks at T-5min before snipe time per D-30 through D-34.
 * Auto-refresh 30s per D-33. Non-blocking per D-32.
 */

import { validateSelectors } from "@taobao-snipe/core";
import type { SelectorsConfig, IStorage, TimeSyncState } from "@taobao-snipe/core";
import { scanCartItems, findTargetItem } from "./cart-scraper.js";

export interface PreflightCheckResult {
  name: string;
  label: string;
  status: "pass" | "warn" | "fail";
  detail: string;
  checkedAt: number;
}

export interface PreflightAPI {
  refresh(): Promise<void>;
  destroy(): void;
  getResults(): PreflightCheckResult[];
  getOverallStatus(): "pass" | "warn" | "fail";
  startAutoRefresh(intervalMs?: number): void;
}

const SVGS: Record<string, string> = {
  pass: `<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#2ed573"/><polyline points="4.5,8 7,10.5 11.5,6" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  warn: `<svg width="16" height="16" viewBox="0 0 16 16"><polygon points="8,2 15,14 1,14" fill="#ffa502"/><line x1="8" y1="7" x2="8" y2="11" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="12.5" r="0.8" fill="#fff"/></svg>`,
  fail: `<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#ff4757"/><line x1="5" y1="5" x2="11" y2="11" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><line x1="11" y1="5" x2="5" y2="11" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>`,
};

const CHECKS = [
  { name: "login", label: "登录状态", iconLabel: "登录" },
  { name: "timeSync", label: "时间同步", iconLabel: "时间" },
  { name: "selectorHealth", label: "页面选择器", iconLabel: "选择器" },
  { name: "targetProduct", label: "目标商品", iconLabel: "商品" },
];

const COLOR: Record<string, string> = { pass: "#2ed573", warn: "#ffa502", fail: "#ff4757" };

function buildDOM(container: HTMLElement): {
  section: HTMLElement;
  titleEl: HTMLElement;
  iconsRow: HTMLElement;
  detailsContainer: HTMLElement;
  iconEls: HTMLElement[];
  setExpanded(expanded: boolean): void;
} {
  const section = document.createElement("div");
  section.setAttribute("data-preflight", "true");
  section.style.cssText = "padding:8px 16px;border-top:1px solid rgba(255,255,255,0.06)";

  const titleEl = document.createElement("div");
  titleEl.setAttribute("data-preflight-title", "true");
  titleEl.style.cssText = "font-size:12px;font-weight:600;color:rgba(255,255,255,0.5);margin-bottom:6px";
  titleEl.textContent = "抢购前检查";
  section.appendChild(titleEl);

  const iconsRow = document.createElement("div");
  iconsRow.setAttribute("data-preflight-icons-row", "true");
  iconsRow.style.cssText = "display:flex;gap:12px;height:24px;align-items:center";
  section.appendChild(iconsRow);

  const detailsContainer = document.createElement("div");
  detailsContainer.setAttribute("data-preflight-details", "true");
  detailsContainer.style.display = "none";
  section.appendChild(detailsContainer);

  const iconEls: HTMLElement[] = [];
  let expanded = false;

  for (const ch of CHECKS) {
    const iconWrap = document.createElement("div");
    iconWrap.setAttribute("data-preflight-icon", ch.name);
    iconWrap.style.cssText = "display:flex;flex-direction:column;align-items:center;cursor:pointer;gap:2px;transition:transform 150ms";
    iconWrap.innerHTML = SVGS.fail + `<span data-preflight-icon-label="true" style="font-size:10px;color:rgba(255,255,255,0.5);line-height:1">${ch.iconLabel}</span>`;

    iconWrap.addEventListener("click", () => {
      expanded = !expanded;
      detailsContainer.style.display = expanded ? "block" : "none";
    });

    iconsRow.appendChild(iconWrap);
    iconEls.push(iconWrap);
  }

  container.appendChild(section);

  return {
    section, titleEl, iconsRow, detailsContainer, iconEls,
    setExpanded(e: boolean) { expanded = e; detailsContainer.style.display = e ? "block" : "none"; },
  };
}

async function checkLogin(): Promise<PreflightCheckResult> {
  const cookie = document.cookie || "";
  const tokens = ["_tb_token_", "cookie2", "unb"];
  const loggedIn = tokens.some(t => cookie.includes(t));
  return {
    name: "login",
    label: "登录状态",
    status: loggedIn ? "pass" : "fail",
    detail: loggedIn ? "已登录" : "未登录 - 请先登录淘宝账号",
    checkedAt: Date.now(),
  };
}

async function checkTimeSync(getSyncState: () => (TimeSyncState | null)): Promise<PreflightCheckResult> {
  const state = getSyncState();
  if (!state) {
    return {
      name: "timeSync",
      label: "时间同步",
      status: "fail",
      detail: "同步失败 - 时间服务器不可达",
      checkedAt: Date.now(),
    };
  }
  let status: "pass" | "warn" | "fail";
  let detail: string;
  if (state.precisionMs <= 100) {
    status = "pass";
    detail = "已同步";
  } else if (state.precisionMs <= 500) {
    status = "warn";
    detail = "同步偏差较大";
  } else {
    status = "fail";
    detail = "同步失败 - 时间服务器不可达";
  }
  if (state.precisionMs <= 100) {
    detail += " +/-" + state.precisionMs + "ms";
  }
  return {
    name: "timeSync",
    label: "时间同步",
    status,
    detail,
    checkedAt: Date.now(),
  };
}

async function checkSelectorHealth(config: SelectorsConfig): Promise<PreflightCheckResult> {
  const { valid, missing } = validateSelectors(config);
  let status: "pass" | "warn" | "fail";
  let detail: string;
  if (missing.length === 0) {
    status = "pass";
    detail = "全部就绪";
  } else if (missing.length <= 2) {
    status = "warn";
    detail = "部分失效";
  } else {
    status = "fail";
    detail = "页面结构可能已变化 - 请等待脚本升级";
  }
  if (missing.length > 0) {
    detail += " (" + missing.join(", ") + ")";
  }
  return {
    name: "selectorHealth",
    label: "页面选择器",
    status,
    detail,
    checkedAt: Date.now(),
  };
}

async function checkTargetProduct(
  storage: IStorage<unknown>,
  selectorsConfig: SelectorsConfig,
): Promise<PreflightCheckResult> {
  let config: { sku?: string } | null = null;
  try {
    config = await storage.get("config");
  } catch { config = null; }

  if (!config || !config.sku) {
    return {
      name: "targetProduct",
      label: "目标商品",
      status: "fail",
      detail: "未配置目标商品",
      checkedAt: Date.now(),
    };
  }

  try {
    const scan = scanCartItems(selectorsConfig);
    const found = findTargetItem(scan.items, config.sku);
    if (found) {
      return {
        name: "targetProduct",
        label: "目标商品",
        status: "pass",
        detail: "可检测 - " + found.title,
        checkedAt: Date.now(),
      };
    }
    return {
      name: "targetProduct",
      label: "目标商品",
      status: "fail",
      detail: "未找到目标商品，请检查 SKU",
      checkedAt: Date.now(),
    };
  } catch {
    return {
      name: "targetProduct",
      label: "目标商品",
      status: "fail",
      detail: "扫描购物车失败",
      checkedAt: Date.now(),
    };
  }
}

export function createPreflight(
  container: HTMLElement,
  storage: IStorage<unknown>,
  selectorsConfig: SelectorsConfig,
  _networkAdapter: unknown,
  timeSyncClient: { getLastSyncState(): TimeSyncState | null },
): PreflightAPI {
  const dom = buildDOM(container);
  let results: PreflightCheckResult[] = [];
  let autoRefreshTimer: ReturnType<typeof setInterval> | null = null;

  async function refresh(): Promise<void> {
    results = await Promise.all([
      checkLogin(),
      checkTimeSync(() => timeSyncClient.getLastSyncState()),
      checkSelectorHealth(selectorsConfig),
      checkTargetProduct(storage, selectorsConfig),
    ]);
    updateDOM();
  }

  function updateDOM(): void {
    for (const r of results) {
      const iconEl = dom.iconEls.find(el => el.getAttribute("data-preflight-icon") === r.name);
      if (!iconEl) continue;
      const svg = SVGS[r.status] ?? SVGS.fail;
      const label = iconEl.querySelector("[data-preflight-icon-label]");
      const labelText = label ? label.textContent : "";
      iconEl.innerHTML = svg + `<span data-preflight-icon-label="true" style="font-size:10px;color:${COLOR[r.status] ?? COLOR.fail};line-height:1">${labelText}</span>`;
    }

    dom.detailsContainer.innerHTML = "";
    for (const r of results) {
      const row = document.createElement("div");
      row.setAttribute("data-preflight-check-row", r.name);
      row.style.cssText = `display:flex;align-items:center;padding:6px 8px;gap:8px;border-left:4px solid ${COLOR[r.status] ?? "#666"};animation:checkFadeIn 200ms ease`;

      const icon = document.createElement("span");
      icon.setAttribute("data-preflight-check-icon", "true");
      icon.innerHTML = SVGS[r.status] ?? SVGS.fail;
      icon.style.cssText = "display:inline-flex;flex-shrink:0";
      row.appendChild(icon);

      const body = document.createElement("div");
      body.style.cssText = "flex:1;min-width:0";

      const nameEl = document.createElement("div");
      nameEl.setAttribute("data-preflight-check-name", "true");
      nameEl.style.cssText = "font-size:14px;font-weight:600;color:#fff";
      nameEl.textContent = r.label;
      body.appendChild(nameEl);

      const detailEl = document.createElement("div");
      detailEl.setAttribute("data-preflight-check-detail", "true");
      detailEl.style.cssText = "font-size:12px;color:rgba(255,255,255,0.6)";
      detailEl.textContent = r.detail;
      body.appendChild(detailEl);

      row.appendChild(body);

      const timeEl = document.createElement("span");
      timeEl.setAttribute("data-preflight-check-time", "true");
      timeEl.style.cssText = "font-size:10px;color:rgba(255,255,255,0.35);flex-shrink:0;align-self:flex-start";
      timeEl.textContent = new Date(r.checkedAt).toLocaleTimeString("zh-CN", { hour12: false });
      row.appendChild(timeEl);

      dom.detailsContainer.appendChild(row);
    }
  }

  function destroy(): void {
    if (autoRefreshTimer !== null) {
      clearInterval(autoRefreshTimer);
      autoRefreshTimer = null;
    }
    dom.section.remove();
  }

  function getResults(): PreflightCheckResult[] {
    return results;
  }

  function getOverallStatus(): "pass" | "warn" | "fail" {
    const failCount = results.filter(r => r.status === "fail").length;
    if (failCount === 0) return "pass";
    if (failCount === results.length && results.length > 0) return "fail";
    return "warn";
  }

  function startAutoRefresh(intervalMs = 30000): void {
    if (autoRefreshTimer !== null) clearInterval(autoRefreshTimer);
    autoRefreshTimer = setInterval(() => { refresh(); }, intervalMs);
  }

  return { refresh, destroy, getResults, getOverallStatus, startAutoRefresh };
}
