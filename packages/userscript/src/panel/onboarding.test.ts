import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createOnboarding } from "./onboarding.js";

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

describe("Onboarding", () => {
  let container: HTMLDivElement;
  let storage: MockStorage;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    storage = new MockStorage();
  });

  afterEach(() => {
    container.remove();
    __gmClearAll();
  });

  it("should return an HTMLElement", () => {
    const el = createOnboarding(container, storage);
    expect(el).toBeInstanceOf(HTMLElement);
  });

  it("should contain the welcome heading", () => {
    const el = createOnboarding(container, storage);
    expect(el.textContent).toContain("欢迎使用抢购助手");
  });

  it("should have 4 onboarding steps", () => {
    const el = createOnboarding(container, storage);
    const steps = el.querySelectorAll('[data-onboarding-step]');
    expect(steps.length).toBe(4);
  });

  it("should contain a warning message", () => {
    const el = createOnboarding(container, storage);
    expect(el.textContent).toContain("请保持在购物车页面");
  });

  it("should have a dismiss button", () => {
    const el = createOnboarding(container, storage);
    const dismissBtn = el.querySelector('[data-onboarding-dismiss]');
    expect(dismissBtn).not.toBeNull();
    expect(dismissBtn?.textContent).toContain("知道了");
  });

  it("should call onDismiss when button is clicked", async () => {
    let dismissed = false;
    const el = createOnboarding(container, storage, () => {
      dismissed = true;
    });
    const dismissBtn = el.querySelector('[data-onboarding-dismiss]') as HTMLElement;
    dismissBtn.click();
    // onDismiss includes set storage + remove element; let the microtask run
    await new Promise((r) => setTimeout(r, 10));
    expect(dismissed).toBe(true);
  });

  it("should set onboardingComplete in storage on dismiss", async () => {
    const el = createOnboarding(container, storage);
    const dismissBtn = el.querySelector('[data-onboarding-dismiss]') as HTMLElement;
    dismissBtn.click();
    await new Promise((r) => setTimeout(r, 10));
    const complete = await storage.get<boolean>("onboardingComplete");
    expect(complete).toBe(true);
  });
});
