/**
 * Cart DOM scanner and target SKU matching (CART-02).
 *
 * Scans cart.taobao.com DOM for cart items using versioned selector
 * configuration, identifies the target SKU via exact and substring
 * matching, and programmatically checks the target checkbox.
 *
 * Uses resolveSelector() with 3-level fallback from @taobao-snipe/core
 * for robust element discovery. All DOM access scoped to a configurable
 * root element (defaults to document).
 *
 * @threat T-02-06: resolveSelector with 3-level fallback validates element
 *   is real DOM; structured scanning avoids stale element references.
 */
import { resolveSelector } from "@taobao-snipe/core";
import type { SelectorsConfig } from "@taobao-snipe/core";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** A single cart item extracted from the cart DOM. */
export interface CartItem {
  /** The SKU identifier text (from the SKU element). */
  sku: string;
  /** The product title text. */
  title: string;
  /** The checkbox input element for this item. */
  checkboxElement: HTMLInputElement;
  /** The price text (e.g. "99.00"). */
  priceText: string;
  /** Whether the checkbox is currently checked. */
  isSelected: boolean;
}

/** Result of scanning the cart DOM. */
export interface CartScanResult {
  /** All detected cart items. */
  items: CartItem[];
  /** Whether a multi-page (next page) indicator was found. */
  hasNextPage: boolean;
}

// ---------------------------------------------------------------------------
// scanCartItems
// ---------------------------------------------------------------------------

/**
 * Scan the DOM for cart items using the provided selector configuration.
 *
 * Resolves the item row selector to find all cart item rows, then for each
 * row extracts the checkbox, SKU, title, and price using sub-selectors
 * scoped to the row element.
 *
 * @param config - The versioned selector configuration (uses config.pages.cart).
 * @param root - Optional root element to scope the query. Defaults to document.
 * @returns The list of detected cart items and a multi-page flag.
 */
export function scanCartItems(
  config: SelectorsConfig,
  root: Document | Element = document,
): CartScanResult {
  const cartSelectors = config.pages.cart;

  // Resolve item row selector to get a working CSS selector and validate DOM
  const rowResolution = resolveSelector(cartSelectors.itemRow, root);
  if (!rowResolution) {
    return { items: [], hasNextPage: false };
  }

  // Use the resolved selector to find ALL matching rows
  const rows = root.querySelectorAll(rowResolution.selector);
  const items: CartItem[] = [];

  for (const row of rows) {
    const checkboxRes = resolveSelector(cartSelectors.itemCheckbox, row);
    const skuRes = resolveSelector(cartSelectors.itemSku, row);
    const titleRes = resolveSelector(cartSelectors.itemTitle, row);
    const priceRes = resolveSelector(cartSelectors.itemPrice, row);

    if (!checkboxRes) continue;

    const checkbox = checkboxRes.element as HTMLInputElement;

    items.push({
      sku: skuRes?.element.textContent?.trim() ?? "",
      title: titleRes?.element.textContent?.trim() ?? "",
      checkboxElement: checkbox,
      priceText: priceRes?.element.textContent?.trim() ?? "",
      isSelected: checkbox.checked,
    });
  }

  // Check for multi-page indicator
  const nextPageRes = resolveSelector(cartSelectors.nextPageButton, root);
  const hasNextPage = nextPageRes !== null;

  return { items, hasNextPage };
}

// ---------------------------------------------------------------------------
// findTargetItem
// ---------------------------------------------------------------------------

/**
 * Find a cart item matching the target SKU.
 *
 * Matching strategy:
 * 1. Exact match (case-sensitive) -- preferred.
 * 2. Case-insensitive substring match (includes) -- fallback.
 *
 * First match of the highest-priority strategy is returned.
 *
 * @param items - The cart items to search.
 * @param targetSku - The target SKU to match.
 * @returns The matching CartItem, or null if not found.
 */
export function findTargetItem(
  items: CartItem[],
  targetSku: string,
): CartItem | null {
  // Strategy 1: exact match
  for (const item of items) {
    if (item.sku === targetSku) return item;
  }

  // Strategy 2: case-insensitive substring match
  const lower = targetSku.toLowerCase();
  for (const item of items) {
    if (item.sku.toLowerCase().includes(lower)) return item;
  }

  return null;
}

// ---------------------------------------------------------------------------
// checkTargetCheckbox
// ---------------------------------------------------------------------------

/**
 * Check the target item's checkbox and dispatch a bubbling change event.
 *
 * The change event uses {bubbles: true} so Taobao's React event system,
 * which delegates events to document, picks up the synthetic change.
 * This is critical for the cart page's JS to register the selection.
 *
 * @param item - The cart item whose checkbox should be checked.
 */
export function checkTargetCheckbox(item: CartItem): void {
  item.checkboxElement.checked = true;
  const event = new Event("change", { bubbles: true });
  item.checkboxElement.dispatchEvent(event);
}

// ---------------------------------------------------------------------------
// isOnCartPage
// ---------------------------------------------------------------------------

/**
 * Check whether the current page is the Taobao cart page.
 *
 * Matches any URL containing "cart.taobao.com" (handles both main
 * cart page and cart sub-pages).
 *
 * @returns true if on cart.taobao.com, false otherwise.
 */
export function isOnCartPage(): boolean {
  try {
    return window.location.href.includes("cart.taobao.com");
  } catch {
    return false;
  }
}
