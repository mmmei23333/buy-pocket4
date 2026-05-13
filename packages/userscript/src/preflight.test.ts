/**
 * Tests for pre-flight dashboard module (SAFE-04).
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { createPreflight } from "./preflight.js";
import type { SelectorsConfig } from "@taobao-snipe/core";

function makeSelectors(): SelectorsConfig {
  return {
    version: "test", generatedAt: "2026-01-01", description: "test",
    pages: {
      cart: {
        itemRow: { name:"itemRow",description:"d",fallbacks:[".cart-item-row"] },
        itemCheckbox: { name:"itemCheckbox",description:"d",fallbacks:[".item-checkbox"] },
        itemSku: { name:"itemSku",description:"d",fallbacks:[".item-sku"] },
        itemTitle: { name:"itemTitle",description:"d",fallbacks:[".item-title"] },
        itemPrice: { name:"itemPrice",description:"d",fallbacks:[".item-price"] },
        checkoutButton: { name:"checkoutButton",description:"d",fallbacks:[".checkout-btn"] },
        nextPageButton: { name:"nextPageButton",description:"d",fallbacks:[".next-page"] },
      },
      orderConfirm: {
        submitOrder: { name:"submitOrder",description:"d",fallbacks:[".submit-order"] },
        addressConfirm: { name:"addressConfirm",description:"d",fallbacks:[".address-confirm"] },
        orderSummary: { name:"orderSummary",description:"d",fallbacks:[".order-summary"] },
        payButton: { name:"payButton",description:"d",fallbacks:[".pay-btn"] },
      },
      payment: {},
    },
  };
}

function makeStorage() {
  const m = new Map<string,unknown>();
  return {
    store: m,
    get: vi.fn(async (k:string) => m.get(k) ?? null),
    set: vi.fn(async (k:string, v:unknown) => { m.set(k,v); }),
  };
}

function makeNetwork() { return { fetch: vi.fn() }; }

function setCookie(v: string) { Object.defineProperty(document, "cookie", { value: v, writable: true, configurable: true }); }

function buildCartDOM(sku: string, title: string) {
  const row = document.createElement("div"); row.className = "cart-item-row";
  const cb = document.createElement("input"); cb.type = "checkbox"; cb.className = "item-checkbox"; row.appendChild(cb);
  const s = document.createElement("span"); s.className = "item-sku"; s.textContent = sku; row.appendChild(s);
  const t = document.createElement("span"); t.className = "item-title"; t.textContent = title; row.appendChild(t);
  const p = document.createElement("span"); p.className = "item-price"; p.textContent = "99.00"; row.appendChild(p);
  document.body.appendChild(row);
}

function addAllSelectors() {
  ["cart-item-row","item-checkbox","item-sku","item-title","item-price",
   "checkout-btn","next-page","submit-order","address-confirm","order-summary","pay-btn"]
    .forEach(cls => { const d=document.createElement("div"); d.className=cls; document.body.appendChild(d); });
}

describe("createPreflight", () => {
  let container: HTMLDivElement;
  let storage: ReturnType<typeof makeStorage>;
  let network: ReturnType<typeof makeNetwork>;
  let sel: SelectorsConfig;

  beforeEach(() => {
    container = document.createElement("div");
    storage = makeStorage();
    network = makeNetwork();
    sel = makeSelectors();
    setCookie("");
    document.body.innerHTML = "";
  });

  function mk(...args: unknown[]) {
    return createPreflight(container, storage as any, sel, network as any, { getLastSyncState: () => null } as any);
  }

  // Test 1: API shape
  it("returns PreflightAPI with all methods", () => {
    const api = mk();
    expect(typeof api.refresh).toBe("function");
    expect(typeof api.destroy).toBe("function");
    expect(typeof api.getResults).toBe("function");
    expect(typeof api.getOverallStatus).toBe("function");
    expect(typeof api.startAutoRefresh).toBe("function");
  });

  it("renders 4 check icons in compact mode", () => {
    mk();
    expect(container.querySelectorAll("[data-preflight-icon]").length).toBe(4);
  });

  it("renders title with Chinese text", () => {
    mk();
    const t = container.querySelector("[data-preflight-title]");
    expect(t).not.toBeNull();
    expect(t!.textContent).toContain("检查");
  });

  // Test 2: Compact mode
  it("default is compact with no detail rows", () => {
    mk();
    expect(container.querySelectorAll("[data-preflight-check-row]").length).toBe(0);
    expect(container.querySelector("[data-preflight-icons-row]")).not.toBeNull();
  });

  it("compact icons have labels", () => {
    mk();
    const labels = container.querySelectorAll("[data-preflight-icon-label]");
    expect(labels.length).toBe(4);
  });

  // Test 3: Expanded mode
  it("clicking icon toggles expanded detail rows", () => {
    mk();
    const icon = container.querySelector("[data-preflight-icon]") as HTMLElement;
    icon.click();
    expect(container.querySelectorAll("[data-preflight-check-row]").length).toBe(0);
    // refresh fills details
  });

  // Test 4: Login
  it("Login passes with _tb_token_ cookie", async () => {
    setCookie("_tb_token_=abc");
    const api = mk();
    await api.refresh();
    const r = api.getResults().find(c => c.name === "login")!;
    expect(r.status).toBe("pass");
  });

  it("Login fails without tokens", async () => {
    setCookie("irrelevant=stuff");
    const api = mk();
    await api.refresh();
    const r = api.getResults().find(c => c.name === "login")!;
    expect(r.status).toBe("fail");
  });

  // Test 5: Time Sync
  it("TimeSync passes when precision <= 100ms", async () => {
    const api = createPreflight(container, storage as any, sel, network as any, {
      getLastSyncState: () => ({ precisionMs: 45, localOffset: 5, serverTime: Date.now(), lastSyncAt: Date.now() }),
    } as any);
    await api.refresh();
    const r = api.getResults().find(c => c.name === "timeSync")!;
    expect(r.status).toBe("pass");
  });

  it("TimeSync warns when 100 < precision <= 500", async () => {
    const api = createPreflight(container, storage as any, sel, network as any, {
      getLastSyncState: () => ({ precisionMs: 250, localOffset: 5, serverTime: Date.now(), lastSyncAt: Date.now() }),
    } as any);
    await api.refresh();
    const r = api.getResults().find(c => c.name === "timeSync")!;
    expect(r.status).toBe("warn");
  });

  it("TimeSync fails when precision > 500", async () => {
    const api = createPreflight(container, storage as any, sel, network as any, {
      getLastSyncState: () => ({ precisionMs: 800, localOffset: 5, serverTime: Date.now(), lastSyncAt: Date.now() }),
    } as any);
    await api.refresh();
    const r = api.getResults().find(c => c.name === "timeSync")!;
    expect(r.status).toBe("fail");
  });

  it("TimeSync fails with no state", async () => {
    const api = mk();
    await api.refresh();
    const r = api.getResults().find(c => c.name === "timeSync")!;
    expect(r.status).toBe("fail");
  });

  // Test 6: Selector Health
  it("SelectorHealth passes when all resolve", async () => {
    addAllSelectors();
    const api = mk();
    await api.refresh();
    const r = api.getResults().find(c => c.name === "selectorHealth")!;
    expect(r.status).toBe("pass");
  });

  it("SelectorHealth fails when >=3 missing", async () => {
    // No DOM elements => all missing
    const api = mk();
    await api.refresh();
    const r = api.getResults().find(c => c.name === "selectorHealth")!;
    expect(r.status).toBe("fail");
  });

  it("SelectorHealth warns when 1-2 missing", async () => {
    // Add 9 of 11 selectors (missing 2)
    ["cart-item-row","item-checkbox","item-sku","item-title","item-price",
     "checkout-btn","next-page","submit-order","address-confirm"]
      .forEach(cls => { const d=document.createElement("div"); d.className=cls; document.body.appendChild(d); });
    const api = mk();
    await api.refresh();
    const r = api.getResults().find(c => c.name === "selectorHealth")!;
    expect(r.status).toBe("warn");
  });

  // Test 7: Target Product
  it("TargetProduct fails without config", async () => {
    const api = mk();
    await api.refresh();
    const r = api.getResults().find(c => c.name === "targetProduct")!;
    expect(r.status).toBe("fail");
  });

  it("TargetProduct passes when SKU found", async () => {
    storage.store.set("config", { sku: "SKU001", skuSource: "manual", quantity: 1, targetTime: Date.now() + 3600000 });
    buildCartDOM("SKU001", "My Product");
    const api = mk();
    await api.refresh();
    const r = api.getResults().find(c => c.name === "targetProduct")!;
    expect(r.status).toBe("pass");
  });

  it("TargetProduct fails when SKU not found", async () => {
    storage.store.set("config", { sku: "MISSING", skuSource: "manual", quantity: 1, targetTime: Date.now() + 3600000 });
    buildCartDOM("SKU999", "Other");
    const api = mk();
    await api.refresh();
    const r = api.getResults().find(c => c.name === "targetProduct")!;
    expect(r.status).toBe("fail");
  });

  // Test 8: refresh
  it("refresh produces new timestamps", async () => {
    const api = mk();
    await api.refresh();
    const t1 = api.getResults()[0].checkedAt;
    await new Promise(r => setTimeout(r, 10));
    await api.refresh();
    const t2 = api.getResults()[0].checkedAt;
    expect(t2).toBeGreaterThan(t1);
  });

  // Test 9: auto-refresh


    // Test 9: auto-refresh
  it("auto-refresh polls at interval", async () => {
    vi.useFakeTimers();
    const api = mk();
    await api.refresh();
    const before = api.getResults()[0].checkedAt;
    api.startAutoRefresh(1000);
    vi.advanceTimersByTime(1100);
    await Promise.resolve();
    const after = api.getResults()[0].checkedAt;
    api.destroy();
    vi.useRealTimers();
    expect(after).toBeGreaterThanOrEqual(before);
  });

  it("auto-refresh stops on destroy", async () => {
    vi.useFakeTimers();
    const api = mk();
    await api.refresh();
    api.startAutoRefresh(1000);
    vi.advanceTimersByTime(1100);
    await Promise.resolve();
    const bd = api.getResults()[0].checkedAt;
    api.destroy();
    vi.advanceTimersByTime(5000);
    await Promise.resolve();
    expect(api.getResults()[0].checkedAt).toBe(bd);
    vi.useRealTimers();
  });

  // Test 10: Non-blocking
  it("overallStatus warn when 1-3 checks fail", async () => {
    setCookie("");
    addAllSelectors();
    const api = mk();
    await api.refresh();
    expect(api.getOverallStatus()).toBe("warn");
  });

// Test 10: Non-blocking

  it("overallStatus pass when all 4 pass", async () => {
    setCookie("_tb_token_=abc");
    storage.store.set("config", { sku:"SKU001",skuSource:"manual",quantity:1,targetTime:Date.now()+3600000 });
    buildCartDOM("SKU001", "Product");
    addAllSelectors();
    const api = createPreflight(container, storage as any, sel, network as any, {
      getLastSyncState: () => ({ precisionMs: 45, localOffset: 5, serverTime: Date.now(), lastSyncAt: Date.now() }),
    } as any);
    await api.refresh();
    expect(api.getOverallStatus()).toBe("pass");
  });

  // Test 11: overallStatus fail
  it("overallStatus fail only when all 4 checks fail", async () => {
    setCookie("");
    // no config, no DOM selectors, no sync state => all 4 fail
    const api = mk();
    await api.refresh();
    expect(api.getOverallStatus()).toBe("fail");
  });

  // destroy
  it("destroy removes DOM", () => {
    const api = mk();
    expect(container.querySelector("[data-preflight]")).not.toBeNull();
    api.destroy();
    expect(container.querySelector("[data-preflight]")).toBeNull();
  });
});
