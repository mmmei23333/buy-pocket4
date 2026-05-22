// @vitest-environment jsdom

import { describe, it, expect, beforeEach } from "vitest";
import { resolveSelector, validateSelectors, type SelectorResolution } from "./selectors.js";
import { SelectorLevel, type SelectorEntry, type SelectorsConfig } from "./selectors/types.js";

function makeEntry(
  name: string,
  description: string,
  fallbacks: string[],
): SelectorEntry {
  return { name, description, fallbacks };
}

describe("resolveSelector", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("matches data-attr selector when element exists", () => {
    document.body.innerHTML = '<button data-spm="checkout">Buy</button>';

    const entry = makeEntry("checkoutBtn", "Checkout button", [
      '[data-spm="checkout"]',
      '[aria-label="buy"]',
      '[class*="btn"]',
    ]);

    const result = resolveSelector(entry);
    expect(result).not.toBeNull();
    expect(result!.element).toBeInstanceOf(HTMLButtonElement);
    expect(result!.selector).toBe('[data-spm="checkout"]');
    expect(result!.level).toBe(SelectorLevel.DATA_ATTR);
  });

  it("falls back to text-content when data-attr absent", () => {
    document.body.innerHTML = '<span aria-label="price">99.00</span>';

    const entry = makeEntry("priceLabel", "Price display", [
      '[data-spm="price"]',
      '[aria-label="price"]',
      '[class*="price"]',
    ]);

    const result = resolveSelector(entry);
    expect(result).not.toBeNull();
    expect(result!.selector).toBe('[aria-label="price"]');
    expect(result!.level).toBe(SelectorLevel.TEXT_CONTENT);
  });

  it("falls back to partial-class when higher-priority absent", () => {
    document.body.innerHTML = '<div class="buy-btn-x7k2m">Buy Now</div>';

    const entry = makeEntry("buyButton", "Buy button", [
      '[data-spm="buy"]',
      '[aria-label="buy"]',
      '[class*="buy-btn"]',
    ]);

    const result = resolveSelector(entry);
    expect(result).not.toBeNull();
    expect(result!.selector).toBe('[class*="buy-btn"]');
    expect(result!.level).toBe(SelectorLevel.PARTIAL_CLASS);
  });

  it("returns null when no fallback matches", () => {
    document.body.innerHTML = '<div class="unrelated">Nope</div>';

    const entry = makeEntry("ghost", "Ghost element", [
      '[data-spm="ghost"]',
      '[aria-label="ghost"]',
      '[class*="ghost-btn"]',
    ]);

    const result = resolveSelector(entry);
    expect(result).toBeNull();
  });

  it("works with custom root element", () => {
    document.body.innerHTML =
      '<div id="outer"><div id="inner"><span data-spm="target">Target</span></div></div>';

    const entry = makeEntry("target", "Target span", [
      '[data-spm="target"]',
    ]);

    // Query from document — should find it
    const docResult = resolveSelector(entry);
    expect(docResult).not.toBeNull();

    // Query from #inner — should still find it
    const inner = document.getElementById("inner")!;
    const innerResult = resolveSelector(entry, inner);
    expect(innerResult).not.toBeNull();
    expect(innerResult!.element.textContent).toBe("Target");

    // Query from a detached div — should NOT find it
    const detached = document.createElement("div");
    detached.innerHTML = "<p>No target here</p>";
    const detachedResult = resolveSelector(entry, detached);
    expect(detachedResult).toBeNull();
  });

  it("matches :has-text() pseudo-class via text content", () => {
    document.body.innerHTML = '<label><span>花呗</span></label>';

    const entry = makeEntry("huabei", "Huabei method", [
      '[data-spm*="huabei"]',
      'label:has-text("花呗")',
      '[class*="huabei"]',
    ]);

    const result = resolveSelector(entry);
    expect(result).not.toBeNull();
    expect(result!.selector).toBe('label:has-text("花呗")');
    expect(result!.level).toBe(SelectorLevel.TEXT_CONTENT);
    expect(result!.element.tagName).toBe("LABEL");
  });

  it("skips :has-text() when text not present", () => {
    document.body.innerHTML = '<label><span>余额宝</span></label>';

    const entry = makeEntry("huabei", "Huabei method", [
      'label:has-text("花呗")',
      '[class*="yuebao"]',
    ]);

    const result = resolveSelector(entry);
    // No match for "花呗" text, and no element with class yuebao
    expect(result).toBeNull();
  });

  it("returns the first match (highest priority)", () => {
    // Both data-attr and class match different elements.
    // Higher priority should win.
    document.body.innerHTML =
      '<button data-spm="checkout">First</button><button class="btn-checkout">Second</button>';

    const entry = makeEntry("btn", "Button", [
      '[data-spm="checkout"]',
      '[class*="btn-checkout"]',
    ]);

    const result = resolveSelector(entry);
    expect(result).not.toBeNull();
    expect(result!.element.textContent).toBe("First");
    expect(result!.level).toBe(SelectorLevel.DATA_ATTR);
  });
});

describe("validateSelectors", () => {
  it("returns valid and missing lists correctly", () => {
    document.body.innerHTML = '<button data-spm="checkout">Buy</button>';

    const config: SelectorsConfig = {
      version: "test",
      generatedAt: "2026-05-12",
      description: "Test config",
      pages: {
        cart: {
          checkoutBtn: {
            name: "checkoutBtn",
            description: "Checkout",
            fallbacks: ['[data-spm="checkout"]'],
          },
          missingBtn: {
            name: "missingBtn",
            description: "Missing",
            fallbacks: ['[data-spm="missing"]'],
          },
        },
        orderConfirm: {
          submitBtn: {
            name: "submitBtn",
            description: "Submit",
            fallbacks: ['[data-spm="checkout"]'],
          },
        },
        payment: {},
      },
    };

    const { valid, missing } = validateSelectors(config);
    expect(valid).toContain("checkoutBtn");
    expect(valid).toContain("submitBtn");
    expect(missing).toContain("missingBtn");
    expect(valid.length).toBe(2);
    expect(missing.length).toBe(1);
  });

  it("returns empty arrays for empty config", () => {
    document.body.innerHTML = "";

    const config: SelectorsConfig = {
      version: "test",
      generatedAt: "2026-05-12",
      description: "Empty",
      pages: { cart: {}, orderConfirm: {}, payment: {} },
    };

    const { valid, missing } = validateSelectors(config);
    expect(valid).toEqual([]);
    expect(missing).toEqual([]);
  });
});
