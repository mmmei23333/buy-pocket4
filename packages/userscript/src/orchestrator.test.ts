import { describe, it, expect, vi, beforeEach } from "vitest";
import { createOrchestrator, checkRehydration } from "./orchestrator.js";
import type { OrchestratorDeps } from "./orchestrator.js";
import type { IStorage, SelectorsConfig } from "@taobao-snipe/core";
import type { SnipeConfig } from "./types.js";
import { PanelState } from "./types.js";
import type { PanelAPI } from "./panel/panel.js";

vi.mock("./cart-scraper.js", () => ({
  scanCartItems: vi.fn(() => ({ items: [{ sku: "T1", title: "Test", checkboxElement: document.createElement("input"), priceText: "99", isSelected: true }], hasNextPage: false })),
  findTargetItem: vi.fn(() => ({ sku: "T1", title: "Test", checkboxElement: document.createElement("input"), priceText: "99", isSelected: true })),
  checkTargetCheckbox: vi.fn(),
  isOnCartPage: vi.fn(() => true),
}));

vi.mock("./result-banner.js", () => ({
  createResultBanner: vi.fn(() => { const d = document.createElement("div"); d.innerHTML = "<button>new</button>"; return d; }),
  createConfirmOverlay: vi.fn(() => document.createElement("div")),
  createErrorBanner: vi.fn(() => document.createElement("div")),
}));

vi.mock("@taobao-snipe/core", async () => {
  const actual = await vi.importActual("@taobao-snipe/core") as any;
  return { ...actual, randomizeClick: vi.fn(() => ({ clientX: 100, clientY: 50 })) };
});

function makeMockStorage(): IStorage {
  const m = new Map<string, any>();
  return { get: vi.fn(async (k: string) => m.get(k) ?? null), set: vi.fn(async (k: string, v: any) => { m.set(k, v); }), remove: vi.fn(async (k: string) => { m.delete(k); }) };
}

function makeMockPanel(): PanelAPI {
  const el = document.createElement("div");
  return { getElement: () => el, setState: vi.fn(), getState: () => PanelState.IDLE, updateCountdown: vi.fn(), updateStatus: vi.fn(), updatePreflight: vi.fn(), showResult: vi.fn(), destroy: vi.fn() };
}

function makeCartSelectors(): SelectorsConfig {
  return { version: "t", generatedAt: "2026-01-01", description: "t", pages: { cart: { itemRow: { name: "ir", description: "", fallbacks: [".r"] }, itemCheckbox: { name: "cb", description: "", fallbacks: [".c"] }, itemSku: { name: "sk", description: "", fallbacks: [".s"] }, itemTitle: { name: "tl", description: "", fallbacks: [".t"] }, itemPrice: { name: "pr", description: "", fallbacks: [".p"] }, nextPageButton: { name: "np", description: "", fallbacks: [".n"] }, checkoutButton: { name: "chk", description: "", fallbacks: [".chk"] } }, orderConfirm: { submitOrder: { name: "sub", description: "", fallbacks: [".s"] } }, payment: {} } };
}

function makeDeps(overrides: Partial<OrchestratorDeps> = {}): OrchestratorDeps {
  return { storage: makeMockStorage(), notification: { notify: vi.fn(async () => {}) }, panel: makeMockPanel(), selectors: makeCartSelectors(), sound: { playSuccessChime: vi.fn(), playFailureTone: vi.fn(), stopAll: vi.fn() }, ...overrides };
}

const testCfg: SnipeConfig = { sku: "T1", skuSource: "manual", quantity: 1, targetTime: Date.now() + 10000 };

describe("createOrchestrator", () => {
  it("should create FSM in IDLE state", () => {
    const orch = createOrchestrator(makeDeps());
    expect(orch.getState()).toBe("IDLE");
  });
  it("start() transitions to SELECTING_CART_ITEMS", () => {
    const orch = createOrchestrator(makeDeps());
    orch.start(testCfg);
    expect(orch.getState()).toBe("SELECTING_CART_ITEMS");
  });
  it("stop() resets FSM, clears checkpoint, resets panel", () => {
    const deps = makeDeps();
    const orch = createOrchestrator(deps);
    orch.stop();
    expect(orch.getState()).toBe("IDLE");
    expect(deps.panel.setState).toHaveBeenCalledWith(PanelState.CONFIGURING);
    expect(deps.sound.stopAll).toHaveBeenCalled();
    expect(deps.storage.remove).toHaveBeenCalledWith("fsmCheckpoint");
  });
});

describe("checkRehydration", () => {
  it("returns null when no checkpoint exists", async () => {
    const s = makeMockStorage();
    expect(await checkRehydration(s)).toBeNull();
  });
  it("returns null for expired checkpoint", async () => {
    const s = makeMockStorage();
    await s.set("fsmCheckpoint", { state: "CLICKING_CHECKOUT", config: testCfg, startedAt: Date.now() - 180000 });
    expect(await checkRehydration(s)).toBeNull();
  });
  it("returns checkpoint when valid", async () => {
    const s = makeMockStorage();
    await s.set("fsmCheckpoint", { state: "CLICKING_CHECKOUT", config: testCfg, startedAt: Date.now() - 30000 });
    const r = await checkRehydration(s);
    expect(r).not.toBeNull();
    expect(r!.state).toBe("CLICKING_CHECKOUT");
  });
});