/** @taobao-snipe/core -- shared core library */

// D-16: Error hierarchy
export { SnipeError, FSMError, SelectorError, TimeSyncError } from "./errors.js";

// Platform abstraction interfaces
export type { IStorage, INetwork, INotification } from "./interfaces.js";

// TIME-04: Client time utilities
export { getMonotonicTime, getLocalTime, computeLocalOffset, getEffectiveTime } from "./time.js";
export type { TimeSyncState } from "./time.js";

// D-09/D-10/D-12: Versioned selector configuration
export { SELECTORS_V1, SelectorLevel } from "./selectors/index.js";
export type { SelectorEntry, PageSelectors, SelectorsConfig } from "./selectors/index.js";

// Checkout FSM (Pattern 2)
export { checkoutTransitions, createFSM } from "./checkout-fsm.js";
export type { CheckoutState, CheckoutEvent, TransitionMap, FSMOptions, FSMInstance } from "./checkout-fsm.js";

// SAFE-03 / D-11: DOM selector engine with 3-level fallback
export { resolveSelector, validateSelectors } from "./selectors.js";
export type { SelectorResolution } from "./selectors.js";

// SAFE-01 / SAFE-02: Anti-detection utilities
export {
  maskWebdriver,
  maskChromeRuntime,
  randomizeClick,
  createHumanMouseEvent,
  exponentialDelay,
  generateClickTrajectory,
} from "./anti-detect.js";
export type { HumanMouseEventOptions, ClickTrajectory } from "./anti-detect.js";
