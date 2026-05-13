import { describe, it, expect, beforeEach } from "vitest";
import { createPanelDOM, initPanel } from "./panel.js";
import type { SnipeConfig, PanelPosition } from "../types.js";
import { PanelState } from "../types.js";

declare function __gmClearAll(): void;
declare function GM_setValue(key: string, value: unknown): void;
declare function GM_getValue(key: string, defaultValue?: unknown): unknown;

// Minimal mock storage for panel tests
class MockStorage {
  private store = new Map<string, unknown>();
  async get<T>(key: string): Promise<T | null> {
    return (this.store.get(key) as T) ?? null;
  }
  async set<T>(key: string, value: T): Promise<void> {
    this.store.set(key, value);
  }
  async remove(key: string): Promise<void> {
    this.store.delete(key);
  }
}

function createMockConfig(): SnipeConfig {
  return {
    sku: "test-sku",
    skuSource: "manual",
    quantity: 1,
    targetTime: Date.now() + 3600000,
  };
}

describe("Panel DOM", () => {
  describe("createPanelDOM", () => {
    it("should create a div with id taobao-snipe-panel", () => {
      const panel = createPanelDOM();
      expect(panel.id).toBe("taobao-snipe-panel");
      expect(panel.tagName).toBe("DIV");
    });

    it("should have fixed positioning with bottom-right placement", () => {
      const panel = createPanelDOM();
      expect(panel.style.position).toBe("fixed");
      expect(panel.style.bottom).toBe("20px");
      expect(panel.style.right).toBe("20px");
    });

    it("should have z-index 2147483647", () => {
      const panel = createPanelDOM();
      expect(panel.style.zIndex).toBe("2147483647");
    });

    it("should contain a header element", () => {
      const panel = createPanelDOM();
      const header = panel.querySelector('[data-panel-header]');
      expect(header).not.toBeNull();
    });

    it("should contain minimize button in header", () => {
      const panel = createPanelDOM();
      const minBtn = panel.querySelector('[data-minimize-btn]');
      expect(minBtn).not.toBeNull();
    });

    it("should contain countdown section", () => {
      const panel = createPanelDOM();
      const countdown = panel.querySelector('[data-countdown-section]');
      expect(countdown).not.toBeNull();
    });

    it("should contain pre-flight section (hidden by default)", () => {
      const panel = createPanelDOM();
      const preflight = panel.querySelector('[data-preflight-section]');
      expect(preflight).not.toBeNull();
    });

    it("should contain stop button (hidden by default)", () => {
      const panel = createPanelDOM();
      const stopBtn = panel.querySelector('[data-stop-btn]') as HTMLElement;
      expect(stopBtn).not.toBeNull();
    });
  });

  describe("initPanel", () => {
    it("should return PanelAPI with required methods", async () => {
      const storage = new MockStorage();
      const config = createMockConfig();

      const api = await initPanel(config, storage);
      expect(api.getElement).toBeInstanceOf(Function);
      expect(api.setState).toBeInstanceOf(Function);
      expect(api.getState).toBeInstanceOf(Function);
      expect(api.updateCountdown).toBeInstanceOf(Function);
      expect(api.updateStatus).toBeInstanceOf(Function);
      expect(api.updatePreflight).toBeInstanceOf(Function);
      expect(api.showResult).toBeInstanceOf(Function);
      expect(api.destroy).toBeInstanceOf(Function);
    });

    it("should create panel with config context", async () => {
      const storage = new MockStorage();
      const config = createMockConfig();

      const api = await initPanel(config, storage);
      const el = api.getElement();
      expect(el.id).toBe("taobao-snipe-panel");
    });
  });
});
