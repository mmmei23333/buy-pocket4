/**
 * Anti-detection utilities (SAFE-01, SAFE-02).
 *
 * Masks browser automation fingerprints and simulates human-like
 * mouse behavior to reduce the risk of Taobao risk-control triggers.
 *
 * @see PITFALLS.md Pitfall 1 for CAPTCHA detection vectors.
 * @see PITFALLS.md Pitfall 6 for isTrusted click rejection.
 * @see ARCHITECTURE.md Anti-Detection Architecture for detection surface overview.
 */

// ---------------------------------------------------------------------------
// SAFE-01: navigator.webdriver masking
// ---------------------------------------------------------------------------

/**
 * Attempt to override navigator.webdriver to return false.
 *
 * Taobao anti-bot scripts check this property. A value of true (set by
 * --enable-automation and headless modes) is an instant red flag.
 *
 * In normal browser sessions (Tampermonkey, Chrome Extension content scripts)
 * this property is already undefined or false, so the override is a no-op.
 * The function exists as a defense-in-depth measure and for environments
 * where the flag may be enabled.
 *
 * @returns true if the property was successfully overridden or was already
 *   falsy. false if the property is read-only and cannot be changed.
 */
export function maskWebdriver(): boolean {
  try {
    if (!(navigator as unknown as Record<string, unknown>).webdriver) {
      return true;
    }

    Object.defineProperty(navigator, "webdriver", {
      get: () => false,
      configurable: true,
      enumerable: false,
    });

    return (navigator as unknown as Record<string, unknown>).webdriver === false;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// maskChromeRuntime (extension-specific, no-op in userscript context)
// ---------------------------------------------------------------------------

/**
 * No-op in userscript context (chrome.runtime is undefined which is good).
 *
 * In Phase 3 Chrome Extension context, this will handle extension-specific
 * masking. Currently a safe no-op for all targets.
 */
export function maskChromeRuntime(): void {
  // No-op: in userscript context chrome.runtime is naturally undefined.
  // Phase 3 extension context will add detection-avoidance here.
}

// ---------------------------------------------------------------------------
// SAFE-02: Human behavior simulation
// ---------------------------------------------------------------------------

/**
 * Generate randomized click coordinates within an element bounding box.
 *
 * Computes the element center, then adds a random offset within +/- spreadPx
 * on both axes. This avoids the robotic pixel-perfect center clicks that
 * anti-bot systems flag.
 *
 * @param element - The target DOM element.
 * @param spreadPx - Maximum offset from center (default 15).
 * @returns Randomized clientX and clientY coordinates.
 */
export function randomizeClick(
  element: Element,
  spreadPx = 15,
): { clientX: number; clientY: number } {
  const rect = element.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const offsetX = (Math.random() * 2 - 1) * spreadPx;
  const offsetY = (Math.random() * 2 - 1) * spreadPx;

  return {
    clientX: Math.round(
      Math.max(rect.left, Math.min(rect.right, centerX + offsetX)),
    ),
    clientY: Math.round(
      Math.max(rect.top, Math.min(rect.bottom, centerY + offsetY)),
    ),
  };
}

/** Options for createHumanMouseEvent(). */
export interface HumanMouseEventOptions {
  /** Override clientX. Defaults to randomized center of element. */
  clientX?: number;
  /** Override clientY. Defaults to randomized center of element. */
  clientY?: number;
  /** Whether the event bubbles. Default: true. */
  bubbles?: boolean;
  /** Whether the event is cancelable. Default: true. */
  cancelable?: boolean;
}

/**
 * Create a synthetic MouseEvent with human-like properties.
 *
 * Uses randomizeClick() for coordinates by default. Sets realistic event
 * properties (bubbles, cancelable, button 0). Does NOT set isTrusted --
 * this is impossible from JavaScript (see PITFALLS.md Pitfall 6).
 *
 * Phase 2 userscripts will combine this with form.submit() fallbacks
 * where isTrusted enforcement blocks synthetic clicks.
 *
 * @param element - The target element.
 * @param type - Mouse event type (e.g. "click", "mousedown", "mouseup").
 * @param options - Optional overrides.
 * @returns A MouseEvent ready for dispatchEvent().
 */
export function createHumanMouseEvent(
  element: Element,
  type: string,
  options: HumanMouseEventOptions = {},
): MouseEvent {
  const coords = randomizeClick(element);

  return new MouseEvent(type, {
    bubbles: options.bubbles ?? true,
    cancelable: options.cancelable ?? true,
    // view omitted — defaults to null, valid in both jsdom and real browsers.
    button: 0,
    buttons: 1,
    clientX: options.clientX ?? coords.clientX,
    clientY: options.clientY ?? coords.clientY,
  });
}

// ---------------------------------------------------------------------------
// Exponential delay
// ---------------------------------------------------------------------------

/**
 * Return a Promise that resolves after an exponentially-distributed delay.
 *
 * Exponential distribution avoids the uniform-interval pattern that anti-bot
 * systems flag. Most delays cluster near the minimum, with occasional longer
 * pauses that mimic human hesitation.
 *
 * @param minMs - Minimum delay in milliseconds (default 5).
 * @param maxMs - Maximum delay in milliseconds (default 40).
 * @returns A Promise that resolves after the delay.
 */
export function exponentialDelay(minMs = 5, maxMs = 40): Promise<void> {
  const lambda = 0.1;
  let delay = (-Math.log(Math.random()) / lambda) * minMs;
  delay = Math.max(minMs, Math.min(maxMs, delay));
  return new Promise((resolve) => setTimeout(resolve, delay));
}

// ---------------------------------------------------------------------------
// Click trajectory generation
// ---------------------------------------------------------------------------

/** A single point on a mouse trajectory. */
export interface ClickTrajectory {
  /** Ordered points along the trajectory. */
  points: Array<{ x: number; y: number; t: number }>;
  /** Total duration of the trajectory in milliseconds. */
  durationMs: number;
}

/**
 * Generate a human-like click trajectory from start to end coordinates.
 *
 * Uses linear interpolation with random jitter at each sample point
 * to simulate natural hand tremors. Sampled at ~60Hz for smooth motion.
 *
 * @param startX - Starting X coordinate.
 * @param startY - Starting Y coordinate.
 * @param endX - Target X coordinate.
 * @param endY - Target Y coordinate.
 * @param durationMs - Total trajectory duration in milliseconds.
 * @returns A ClickTrajectory with sampled points and duration.
 */
export function generateClickTrajectory(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  durationMs: number,
): ClickTrajectory {
  const sampleInterval = 16;
  const sampleCount = Math.max(2, Math.ceil(durationMs / sampleInterval));
  const points: Array<{ x: number; y: number; t: number }> = [];

  for (let i = 0; i < sampleCount; i++) {
    const t = (i / (sampleCount - 1)) * durationMs;
    const progress = i / (sampleCount - 1);
    const jitterX = (Math.random() - 0.5) * 4;
    const jitterY = (Math.random() - 0.5) * 4;
    const x = Math.round(startX + (endX - startX) * progress + jitterX);
    const y = Math.round(startY + (endY - startY) * progress + jitterY);
    points.push({ x, y, t });
  }

  return { points, durationMs };
}
