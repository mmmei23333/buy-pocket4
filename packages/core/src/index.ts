/** @taobao-snipe/core -- shared core library */

// D-16: Error hierarchy
export { SnipeError, FSMError, SelectorError, TimeSyncError } from "./errors.js";

// Platform abstraction interfaces
export type { IStorage, INetwork, INotification } from "./interfaces.js";

// TIME-04: Client time utilities
export { getMonotonicTime, getLocalTime, computeLocalOffset, getEffectiveTime } from "./time.js";
export type { TimeSyncState } from "./time.js";
