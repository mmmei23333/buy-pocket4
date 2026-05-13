import { describe, it, expect, beforeEach } from "vitest";
import {
  scanCartItems,
  findTargetItem,
  checkTargetCheckbox,
  isOnCartPage,
} from "./cart-scraper.js";
import type { CartItem } from "./cart-scraper.js";
import type { SelectorsConfig } from "@taobao-snipe/core";

function makeCartSelectors(): SelectorsConfig {
  return {
    version: "test-v1",
    generatedAt: "2026-01-01",
    description: "Test cart selectors",
    pages: {
      cart: {
        itemRow: { name: "itemRow", description: "Cart item rows", fallbacks: [".cart-item-row"] },
        itemCheckbox: { name: "itemCheckbox", description: "Item checkbox", fallbacks: [".item-checkbox"] },
        itemSku: { name: "itemSku", description: "Item SKU", fallbacks: [".item-sku"] },
        itemTitle: { name: "itemTitle", description: "Item title", fallbacks: [".item-title"] },
        itemPrice: { name: "itemPrice", description: "Item price", fallbacks: [".item-price"] },
        nextPageButton: { name: "nextPageButton", description: "Next page button", fallbacks: [".next-page"] },
      },
      orderConfirm: {},
      payment: {},
    },
  };
}

function buildCartDOM(): HTMLDivElement {
  const root = document.createElement("div");
  const rows: [string, string, string, boolean][] = [
    ["SKU10001", "Product One", "99.00", true],
    ["SKU20002", "Product Two", "199.00", false],
    ["SKU10001-black", "Product One Black", "109.00", true],
  ];
  for (const [sku, title, price, checked] of rows) {
    const row = document.createElement("div");
    row.className = "cart-item-row";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.className = "item-checkbox";
    cb.checked = checked;
    row.appendChild(cb);
    [sku, title, price].forEach((text, j) => {
      const span = document.createElement("span");
      span.className = ["item-sku", "item-title", "item-price"][j];
      span.textContent = text;
      row.appendChild(span);
    });
    root.appendChild(row);
  }
  return root;
}

function buildCartDOMWithNextPage(): HTMLDivElement {
  const root = buildCartDOM();
  const nextLink = document.createElement("a");
  nextLink.className = "next-page";
  nextLink.textContent = "下一页";
  root.appendChild(nextLink);
  return root;
}

describe("scanCartItems", () => {
  it("should return CartItem[] from mock DOM matching cart selectors", () => {
    const root = buildCartDOM();
    const config = makeCartSelectors();
    const result = scanCartItems(config, root);
    expect(result.items).toHaveLength(3);
    expect(result.hasNextPage).toBe(false);
  });

  it("should populate CartItem with correct shape", () => {
    const root = buildCartDOM();
    const config = makeCartSelectors();
    const result = scanCartItems(config, root);
    const item = result.items[0];
    expect(item.sku).toBe("SKU10001");
    expect(item.title).toBe("Product One");
    expect(item.priceText).toBe("99.00");
    expect(item.isSelected).toBe(true);
    expect(item.checkboxElement).toBeInstanceOf(HTMLInputElement);
  });

  it("should read isSelected=false for unchecked items", () => {
    const root = buildCartDOM();
    const config = makeCartSelectors();
    const result = scanCartItems(config, root);
    expect(result.items[1].isSelected).toBe(false);
  });

  it("should return hasNextPage=true when next page element exists", () => {
    const root = buildCartDOMWithNextPage();
    const config = makeCartSelectors();
    const result = scanCartItems(config, root);
    expect(result.hasNextPage).toBe(true);
  });

  it("should return empty items when no rows match", () => {
    const root = document.createElement("div");
    root.innerHTML = "<p>No cart items here</p>";
    const config = makeCartSelectors();
    const result = scanCartItems(config, root);
    expect(result.items).toHaveLength(0);
    expect(result.hasNextPage).toBe(false);
  });
});

describe("findTargetItem", () => {
  let items: CartItem[];
  beforeEach(() => {
    const root = buildCartDOM();
    const config = makeCartSelectors();
    items = scanCartItems(config, root).items;
  });

  it("should match by exact SKU", () => {
    const found = findTargetItem(items, "SKU10001");
    expect(found).not.toBeNull();
    expect(found!.sku).toBe("SKU10001");
  });

  it("should match by case-insensitive substring", () => {
    const found = findTargetItem(items, "sku10001");
    expect(found).not.toBeNull();
    expect(found!.sku).toBe("SKU10001");
  });

  it("should return null when no match", () => {
    const found = findTargetItem(items, "NONEXISTENT");
    expect(found).toBeNull();
  });

  it("should prefer exact match over substring", () => {
    const found = findTargetItem(items, "SKU10001");
    expect(found).not.toBeNull();
    expect(found!.title).toBe("Product One");
  });
});

describe("checkTargetCheckbox", () => {
  it("should set checked=true and dispatch change event", () => {
    const root = buildCartDOM();
    const config = makeCartSelectors();
    const result = scanCartItems(config, root);
    const item = result.items[1];
    expect(item.isSelected).toBe(false);
    let changeFired = false;
    item.checkboxElement.addEventListener("change", () => { changeFired = true; });
    checkTargetCheckbox(item);
    expect((item.checkboxElement as HTMLInputElement).checked).toBe(true);
    expect(changeFired).toBe(true);
  });

  it("should dispatch change with bubbles:true for React", () => {
    const root = buildCartDOM();
    const config = makeCartSelectors();
    const result = scanCartItems(config, root);
    const item = result.items[1];
    let captured: Event | null = null;
    root.addEventListener("change", (e) => { captured = e; });
    checkTargetCheckbox(item);
    expect(captured).not.toBeNull();
    expect(captured!.bubbles).toBe(true);
  });
});

describe("isOnCartPage", () => {
  it("should return true for cart.taobao.com", () => {
    const orig = window.location.href;
    Object.defineProperty(window, "location", { value: { href: "https://cart.taobao.com/cart.htm" }, writable: true, configurable: true });
    expect(isOnCartPage()).toBe(true);
    Object.defineProperty(window, "location", { value: { href: orig }, writable: true, configurable: true });
  });

  it("should return false for buy.taobao.com", () => {
    const orig = window.location.href;
    Object.defineProperty(window, "location", { value: { href: "https://buy.taobao.com/auction/order.htm" }, writable: true, configurable: true });
    expect(isOnCartPage()).toBe(false);
    Object.defineProperty(window, "location", { value: { href: orig }, writable: true, configurable: true });
  });
});
