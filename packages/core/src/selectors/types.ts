/**
 * Selector configuration type definitions (D-09, D-10, D-12).
 *
 * Selectors are organized by page (cart, orderConfirm, payment) following
 * the checkout FSM page navigation. Each SelectorEntry contains a multi-level
 * fallback chain (D-11): data-* attributes -> text content -> partial class.
 */

/**
 * Selector fallback priority levels.
 *
 * Ordered from most stable to least stable (per PITFALLS.md Pitfall 2):
 * - DATA_ATTR: Taobao own tracking attributes (data-spm, data-item-id) -- most stable
 * - TEXT_CONTENT: Business text content -- rarely changes
 * - PARTIAL_CLASS: Partial attribute matching (class*=xxx, class^=xxx) -- survives hash changes
 */
export enum SelectorLevel {
  /** data-* attributes (e.g. [data-spm="checkout"]) -- highest priority, most stable */
  DATA_ATTR = "data-attr",
  /** Text content matching -- business text rarely changes */
  TEXT_CONTENT = "text-content",
  /** Partial CSS class matching ([class*="buy"]) -- survives CSS module hash changes */
  PARTIAL_CLASS = "partial-class",
}

/**
 * A single DOM selector entry with fallback chain.
 *
 * The fallbacks array is ordered by priority (most stable first).
 * The selector engine tries each in order until one matches a visible,
 * attached DOM element. If all fail, a SelectorError is thrown.
 */
export interface SelectorEntry {
  /** Human-readable name (e.g. "checkout-submit-button"). */
  name: string;
  /** Description of what this element represents in the checkout flow. */
  description: string;
  /**
   * CSS selectors in priority order (data-attr first, then text, then class).
   * Each critical element should have 3-4 fallback selectors (D-11).
   */
  fallbacks: string[];
}

/**
 * Page-level selector map.
 *
 * Each key is a semantic element name (e.g. "checkoutButton", "submitOrder").
 * Values are SelectorEntry objects with fallback chains.
 */
export type PageSelectors = Record<string, SelectorEntry>;

/**
 * Top-level versioned selector configuration (D-09).
 *
 * Bundled at build time via static import (D-10). Organized by page
 * to match the checkout FSM navigation model (D-12).
 */
export interface SelectorsConfig {
  /** Version tag (e.g. "v1", "v2"). Swap versions when Taobao DOM changes. */
  version: string;
  /** ISO 8601 date when this config was generated/updated. */
  generatedAt: string;
  /** Human-readable description of what is captured. */
  description: string;
  /** Per-page selector maps. */
  pages: {
    /** Selectors for the cart page (cart.taobao.com/cart.htm). */
    cart: PageSelectors;
    /** Selectors for the order confirm page (buy.taobao.com/auction/...). */
    orderConfirm: PageSelectors;
    /** Selectors for the Alipay payment page. */
    payment: PageSelectors;
  };
}
