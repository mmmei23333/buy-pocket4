import { describe, it, expect } from "vitest";
import {
  createResultBanner,
  createConfirmOverlay,
  createErrorBanner,
} from "./result-banner.js";
import { SnipeError, SelectorError, TimeSyncError } from "@taobao-snipe/core";

function getText(el: HTMLElement): string {
  return el.textContent ?? "";
}

function getButtonText(el: HTMLElement): string {
  const btn = el.querySelector("button");
  return btn?.textContent ?? "";
}

describe("createResultBanner", () => {
  it("should render green banner with order info for SUCCESS", () => {
    const banner = createResultBanner("SUCCESS", { orderId: "123" });
    document.body.appendChild(banner);
    const text = getText(banner);
    expect(text).toContain("下单成功");
    expect(text).toContain("123");
    expect(text).toContain("新的抢购");
    document.body.removeChild(banner);
  });

  it("should render red banner for FAILED_CAPTCHA", () => {
    const banner = createResultBanner("FAILED_CAPTCHA");
    document.body.appendChild(banner);
    const text = getText(banner);
    expect(text).toContain("触发风控验证码");
    expect(text).toContain("重新配置");
    document.body.removeChild(banner);
  });

  it("should map FAILED_RISK_CONTROL to Chinese message", () => {
    const banner = createResultBanner("FAILED_RISK_CONTROL");
    document.body.appendChild(banner);
    expect(getText(banner)).toContain("被风控系统拦截");
    document.body.removeChild(banner);
  });

  it("should map FAILED_SESSION_EXPIRED to Chinese message", () => {
    const banner = createResultBanner("FAILED_SESSION_EXPIRED");
    document.body.appendChild(banner);
    expect(getText(banner)).toContain("淘宝登录已过期");
    document.body.removeChild(banner);
  });

  it("should map FAILED_TIMEOUT to Chinese message", () => {
    const banner = createResultBanner("FAILED_TIMEOUT");
    document.body.appendChild(banner);
    expect(getText(banner)).toContain("操作超时");
    document.body.removeChild(banner);
  });

  it("should render 新的抢购 button for SUCCESS", () => {
    const banner = createResultBanner("SUCCESS", { orderId: "123" });
    document.body.appendChild(banner);
    expect(getButtonText(banner)).toBe("新的抢购");
    document.body.removeChild(banner);
  });

  it("should render 重新配置 button for FAILED", () => {
    const banner = createResultBanner("FAILED_RISK_CONTROL");
    document.body.appendChild(banner);
    expect(getButtonText(banner)).toBe("重新配置");
    document.body.removeChild(banner);
  });
});

describe("createConfirmOverlay", () => {
  it("should return a fixed-position glass bar DOM", () => {
    const overlay = createConfirmOverlay();
    document.body.appendChild(overlay);
    expect(overlay.style.position).toBe("fixed");
    expect(overlay instanceof HTMLElement).toBe(true);
    const text = getText(overlay);
    expect(text).toContain("提交订单中");
    document.body.removeChild(overlay);
  });

  it("should NOT contain SKU/countdown config elements", () => {
    const overlay = createConfirmOverlay();
    document.body.appendChild(overlay);
    const text = getText(overlay);
    expect(text).not.toContain("SKU");
    expect(text).not.toContain("countdown");
    document.body.removeChild(overlay);
  });
});

describe("createErrorBanner", () => {
  it("should map SELECTOR_NOT_FOUND code to Chinese", () => {
    const err = new SelectorError("Not found", "SELECTOR_NOT_FOUND");
    const banner = createErrorBanner(err);
    document.body.appendChild(banner);
    expect(getText(banner)).toContain("页面关键元素未找到");
    document.body.removeChild(banner);
  });

  it("should map TIME_SYNC_FAILED code to Chinese", () => {
    const err = new TimeSyncError("Sync failed", "TIME_SYNC_FAILED");
    const banner = createErrorBanner(err);
    document.body.appendChild(banner);
    expect(getText(banner)).toContain("时间同步失败");
    document.body.removeChild(banner);
  });

  it("should map GENERIC_ERROR to generic Chinese message", () => {
    const err = new SnipeError("SnipeError", "Something wrong", "GENERIC_ERROR");
    const banner = createErrorBanner(err);
    document.body.appendChild(banner);
    expect(getText(banner)).toContain("抢购失败");
    document.body.removeChild(banner);
  });

  it("should map unknown codes to generic Chinese message", () => {
    const err = new SnipeError("SnipeError", "Unknown", "UNKNOWN_CODE");
    const banner = createErrorBanner(err);
    document.body.appendChild(banner);
    expect(getText(banner)).toContain("抢购失败");
    document.body.removeChild(banner);
  });

  it("should NOT leak raw error code into DOM (T-02-10)", () => {
    const err = new SelectorError("Not found", "SELECTOR_NOT_FOUND");
    const banner = createErrorBanner(err);
    document.body.appendChild(banner);
    expect(getText(banner)).not.toContain("SELECTOR_NOT_FOUND");
    expect(banner.innerHTML).not.toContain("SELECTOR_NOT_FOUND");
    document.body.removeChild(banner);
  });
});
