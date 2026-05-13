import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createConfigForm } from "./config-form.js";
import type { SnipeConfig } from "../types.js";

declare function __gmClearAll(): void;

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

function makeConfig(overrides?: Partial<SnipeConfig>): SnipeConfig {
  return {
    sku: "test-sku",
    skuSource: "manual",
    quantity: 1,
    targetTime: Date.now() + 3600000,
    ...overrides,
  };
}

describe("createConfigForm", () => {
  let container: HTMLDivElement;
  let storage: MockStorage;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    storage = new MockStorage();
    vi.useFakeTimers();
  });

  afterEach(() => {
    container.remove();
    __gmClearAll();
    vi.useRealTimers();
  });

  it("should return getConfig, setConfig, validate, and destroy methods", () => {
    const form = createConfigForm(container, makeConfig(), storage, () => {});
    expect(form.getConfig).toBeInstanceOf(Function);
    expect(form.setConfig).toBeInstanceOf(Function);
    expect(form.validate).toBeInstanceOf(Function);
    expect(form.destroy).toBeInstanceOf(Function);
  });

  it("should validate a valid config as null (no errors)", () => {
    const config = makeConfig();
    const form = createConfigForm(container, config, storage, () => {});
    const errors = form.validate();
    expect(errors).toBeNull();
  });

  it("should reject empty SKU", () => {
    const config = makeConfig({ sku: "" });
    const form = createConfigForm(container, config, storage, () => {});
    const errors = form.validate();
    expect(errors).not.toBeNull();
    expect(errors!.sku).toBeDefined();
  });

  it("should reject quantity < 1", () => {
    const config = makeConfig({ quantity: 0 });
    const form = createConfigForm(container, config, storage, () => {});
    const errors = form.validate();
    expect(errors).not.toBeNull();
    expect(errors!.quantity).toBeDefined();
  });

  it("should reject quantity > 99", () => {
    const config = makeConfig({ quantity: 100 });
    const form = createConfigForm(container, config, storage, () => {});
    const errors = form.validate();
    expect(errors).not.toBeNull();
    expect(errors!.quantity).toBeDefined();
  });

  it("should reject past target time", () => {
    const config = makeConfig({ targetTime: Date.now() - 1000 });
    const form = createConfigForm(container, config, storage, () => {});
    const errors = form.validate();
    expect(errors).not.toBeNull();
    expect(errors!.targetTime).toBeDefined();
  });

  it("should trigger auto-save on input change (debounced 300ms)", () => {
    const config = makeConfig();
    const onConfigChange = vi.fn();
    const form = createConfigForm(container, config, storage, onConfigChange);

    // Simulate input change
    const skuInput = container.querySelector('[data-config-sku]') as HTMLInputElement;
    if (skuInput) {
      skuInput.value = "new-sku";
      skuInput.dispatchEvent(new Event("input", { bubbles: true }));
    }

    // Auto-save should NOT fire immediately (debounce)
    expect(onConfigChange).not.toHaveBeenCalled();

    // Fast-forward 300ms
    vi.advanceTimersByTime(300);

    // Auto-save should have fired now
    expect(onConfigChange).toHaveBeenCalled();
  });
});
