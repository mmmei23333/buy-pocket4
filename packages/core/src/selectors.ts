/**
 * DOM selector engine with 3-level fallback chain (SAFE-03, D-11).
 *
 * Resolves target elements from versioned JSON selector configuration.
 * Each selector entry has a multi-level fallback array ordered by stability:
 * data-* attributes -> text content -> partial CSS class match.
 *
 * @see PITFALLS.md Pitfall 2 for why selectors must be versioned with fallbacks.
 * @see PITFALLS.md Pitfall 8 for why stale element references must be avoided.
 */

import type { SelectorEntry, SelectorsConfig } from "./selectors/types.js";
import { SelectorLevel } from "./selectors/types.js";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Successful resolution result. */
export interface SelectorResolution {
  /** The matched DOM element. */
  element: Element;
  /** The CSS selector that matched. */
  selector: string;
  /** The fallback level at which the match occurred (DATA_ATTR, TEXT_CONTENT, or PARTIAL_CLASS). */
  level: SelectorLevel;
}

// ---------------------------------------------------------------------------
// Resolve
// ---------------------------------------------------------------------------

/**
 * Resolve a selector entry against the current DOM.
 *
 * Iterates the entry's fallbacks array in priority order (D-11).
 * Returns the first match, or null if no fallback selector matches.
 *
 * @param entry - The selector entry with fallback chain.
 * @param root - Optional root element to scope the query. Defaults to document.
 * @returns A SelectorResolution on success, or null if no match.
 *
 * @example
 * ```ts
 * const entry: SelectorEntry = {
 *   name: "checkoutButton",
 *   description: "The checkout submit button",
 *   fallbacks: ['[data-spm="checkout"]', '[aria-label="submit order"]', '[class*="buy-btn"]'],
 * };
 * const result = resolveSelector(entry);
 * if (result) {
 *   console.log(`Matched via ${result.level}: ${result.selector}`);
 * }
 * ```
 */
const HAS_TEXT_RE = /^(.+?):has-text\(["'](.+?)["']\)$/;

function resolveByText(
  root: Document | Element,
  prefix: string,
  text: string,
): Element | null {
  const candidates = root.querySelectorAll(prefix || "*");
  for (let i = 0; i < candidates.length; i++) {
    if (candidates[i].textContent?.includes(text)) {
      return candidates[i];
    }
  }
  return null;
}

export function resolveSelector(
  entry: SelectorEntry,
  root?: Document | Element,
): SelectorResolution | null {
  const scope = root ?? document;

  const levelMap: SelectorLevel[] = [
    SelectorLevel.DATA_ATTR,
    SelectorLevel.TEXT_CONTENT,
    SelectorLevel.PARTIAL_CLASS,
  ];

  for (let i = 0; i < entry.fallbacks.length && i < levelMap.length; i++) {
    const selector = entry.fallbacks[i];
    const level = levelMap[i];

    const m = selector.match(HAS_TEXT_RE);
    if (m) {
      const element = resolveByText(scope, m[1], m[2]);
      if (element) {
        return { element, selector, level };
      }
      continue;
    }

    const element = scope.querySelector(selector);
    if (element) {
      return { element, selector, level };
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Validate
// ---------------------------------------------------------------------------

/**
 * Pre-flight selector validation.
 *
 * Iterates all configured selectors across all pages and checks whether
 * at least one fallback resolves in the current DOM. Returns lists of
 * entry names grouped by validity.
 *
 * Useful as a Phase 2 pre-flight health check: call 5 minutes before
 * sniping time to detect broken selectors before they cause a failure.
 *
 * @param config - The versioned selector configuration.
 * @returns An object with `valid` (names that resolved) and `missing` (names that did not).
 */
export function validateSelectors(config: SelectorsConfig): {
  valid: string[];
  missing: string[];
} {
  const valid: string[] = [];
  const missing: string[] = [];

  for (const page of ["cart", "orderConfirm", "payment"] as const) {
    const pageSelectors = config.pages[page];
    for (const [name, entry] of Object.entries(pageSelectors)) {
      const resolved = resolveSelector(entry);
      if (resolved) {
        valid.push(name);
      } else {
        missing.push(name);
      }
    }
  }

  return { valid, missing };
}
