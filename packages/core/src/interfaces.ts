/**
 * Platform abstraction interfaces (Pattern 1: Adapter Pattern).
 *
 * Core business logic depends on these interfaces. Each platform (Tampermonkey,
 * Chrome Extension) provides concrete implementations. This keeps the core library
 * testable without browser APIs and allows adding new platforms later.
 *
 * @see ARCHITECTURE.md Pattern 1 for design rationale.
 */

/**
 * Abstract key-value storage interface.
 *
 * @remarks
 * Platform adapters:
 * - Userscript: backed by GM_setValue / GM_getValue
 * - Extension: backed by chrome.storage.local
 *
 * @typeParam T - The type of value stored. Must be JSON-serializable.
 */
export interface IStorage<T = unknown> {
  /** Retrieve a value by key. Returns null if key does not exist. */
  get<R = T>(key: string): Promise<R | null>;

  /** Persist a value under the given key. */
  set(key: string, value: T): Promise<void>;

  /** Remove a key and its associated value. */
  remove(key: string): Promise<void>;
}

/**
 * Abstract network request interface.
 *
 * @remarks
 * Platform adapters:
 * - Userscript: backed by GM_xmlhttpRequest (cross-origin capability)
 * - Extension: backed by fetch() (service worker context, no CORS)
 *
 * Used as a dependency-injection adapter so core logic never calls fetch()
 * or GM_xmlhttpRequest directly.
 */
export interface INetwork {
  /**
   * Perform an HTTP request.
   *
   * @param url - The request URL.
   * @param options - Standard RequestInit options (method, headers, body, etc.).
   * @returns A Response-like object.
   */
  fetch(url: string, options?: RequestInit): Promise<Response>;
}

/**
 * Abstract desktop notification interface.
 *
 * @remarks
 * Platform adapters:
 * - Userscript: backed by GM_notification
 * - Extension: backed by chrome.notifications
 *
 * Used for snipe result feedback (success, failure, captcha detected).
 */
export interface INotification {
  /**
   * Display a desktop notification.
   *
   * @param title - Notification title.
   * @param message - Notification body text.
   * @param type - Notification type: success, error, or informational.
   */
  notify(title: string, message: string, type: "success" | "error" | "info"): Promise<void>;
}
