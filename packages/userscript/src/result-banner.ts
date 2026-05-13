/**
 * Snipe result display with Chinese messages and reset buttons (CART-05).
 */
import type { CheckoutState } from "@taobao-snipe/core";
import type { SnipeError } from "@taobao-snipe/core";

const STATE_MESSAGES: Record<string, string> = {
  SUCCESS: "下单成功! 订单号: {orderId}",
  FAILED_CAPTCHA: "触发风控验证码 - 请在页面上手动完成验证后重试",
  FAILED_RISK_CONTROL: "被风控系统拦截 - 建议稍后重试或检查账号状态",
  FAILED_SESSION_EXPIRED: "淘宝登录已过期 - 请重新登录后刷新页面",
  FAILED_TIMEOUT: "操作超时 - 网络可能不稳定,请检查后重试",
};

const ERROR_MESSAGES: Record<string, string> = {
  SELECTOR_NOT_FOUND: "页面关键元素未找到 - 淘宝页面可能已更新,请等待脚本升级",
  TIME_SYNC_FAILED: "时间同步失败 - 无法获取精确时间,请检查网络连接",
  GENERIC_ERROR: "抢购失败 - 请检查配置后重试",
};

const FALLBACK_ERROR_MSG = "抢购失败 - 请检查配置后重试";

function createBannerContainer(accentColor: string, borderColor: string): HTMLElement {
  const container = document.createElement("div");
  const isGreen = accentColor === "#2ed573";
  const r = isGreen ? "46,213,115" : "255,71,87";
  Object.assign(container.style, {
    padding: "16px", margin: "8px 0", borderRadius: "8px",
    background: `rgba(${r}, 0.08)`, border: `1px solid ${borderColor}`,
    textAlign: "center" as const, fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
    fontSize: "14px", lineHeight: "1.5", color: "#ffffff",
  });
  return container;
}

function createMessageEl(text: string, color: string): HTMLElement {
  const p = document.createElement("p");
  p.textContent = text;
  p.style.cssText = `margin:0 0 12px 0;color:${color};font-weight:600;font-size:16px`;
  return p;
}

function createResetButton(text: string, borderColor: string): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.textContent = text;
  Object.assign(btn.style, {
    padding: "8px 24px", background: "transparent",
    border: `1px solid ${borderColor}`, borderRadius: "6px",
    color: borderColor, fontSize: "12px", fontWeight: "600" as const,
    cursor: "pointer" as const, transition: "background 150ms ease",
  });
  return btn;
}

export function createResultBanner(state: CheckoutState, details?: { orderId?: string }): HTMLElement {
  const isSuccess = state === "SUCCESS";
  const accentColor = isSuccess ? "#2ed573" : "#ff4757";
  const borderColor = isSuccess ? "#2ed573" : "rgba(255,71,87,0.6)";
  const container = createBannerContainer(accentColor, borderColor);
  let msg = STATE_MESSAGES[state] ?? "抢购完成";
  if (isSuccess && details?.orderId) msg = msg.replace("{orderId}", details.orderId);
  else if (isSuccess) msg = msg.replace("{orderId}", "-");
  const p = createMessageEl(msg, accentColor);
  container.appendChild(p);
  const btnText = isSuccess ? "新的抢购" : "重新配置";
  container.appendChild(createResetButton(btnText, borderColor));
  return container;
}

export function createConfirmOverlay(): HTMLElement {
  const overlay = document.createElement("div");
  overlay.setAttribute("data-confirm-overlay", "true");
  Object.assign(overlay.style, {
    position: "fixed", bottom: "20px", left: "50%", transform: "translateX(-50%)",
    width: "280px", height: "80px", background: "rgba(26, 26, 46, 0.92)",
    backdropFilter: "blur(12px)", borderRadius: "12px",
    border: "1px solid rgba(0, 212, 255, 0.3)",
    boxShadow: "0 8px 32px rgba(0,0,0,0.4), 0 0 20px rgba(0,212,255,0.15)",
    zIndex: "2147483647", display: "flex", alignItems: "center",
    justifyContent: "center", gap: "10px",
    fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
    fontSize: "14px", color: "#ffffff",
  });
  const dot = document.createElement("span");
  dot.style.cssText = "width:8px;height:8px;border-radius:50%;background-color:#00d4ff;flex-shrink:0";
  overlay.appendChild(dot);
  const text = document.createElement("span");
  text.textContent = "提交订单中...";
  text.style.cssText = "color:rgba(255,255,255,0.8);font-size:14px";
  overlay.appendChild(text);
  return overlay;
}

export function createErrorBanner(error: SnipeError): HTMLElement {
  const msg = ERROR_MESSAGES[error.code] ?? FALLBACK_ERROR_MSG;
  const banner = document.createElement("div");
  Object.assign(banner.style, {
    padding: "12px 16px", margin: "8px 0", borderRadius: "8px",
    background: "rgba(255,71,87,0.08)", border: "1px solid rgba(255,71,87,0.4)",
    textAlign: "center" as const, fontSize: "13px", lineHeight: "1.5", color: "#ff4757",
  });
  const p = document.createElement("p");
  p.textContent = msg;
  p.style.cssText = "margin:0";
  banner.appendChild(p);
  return banner;
}