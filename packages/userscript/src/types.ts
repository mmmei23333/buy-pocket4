/**
 * Core type definitions for the Tampermonkey userscript.
 *
 * @see 02-UI-SPEC.md for PanelState enumeration and SnipeConfig shape.
 */

/** Panel display states (9 values per UI-SPEC). */
export enum PanelState {
  FIRST_INSTALL = "FIRST_INSTALL",
  IDLE = "IDLE",
  CONFIGURING = "CONFIGURING",
  ARMED = "ARMED",
  PRE_FLIGHT = "PRE_FLIGHT",
  SNIPING = "SNIPING",
  SUCCESS = "SUCCESS",
  FAILED = "FAILED",
  STOPPED = "STOPPED",
}

/** User-configured snipe target. Persisted via GM_setValue. */
export interface SnipeConfig {
  /** Target SKU identifier. */
  sku: string;
  /** Source of SKU: auto-detected or user-entered. */
  skuSource: "auto" | "manual";
  /** Purchase quantity (1-99). */
  quantity: number;
  /** Target time as Unix timestamp in milliseconds. */
  targetTime: number;
}

/** A single pre-flight check result. */
export interface PreflightCheck {
  /** Name of the check (e.g. "登录状态"). */
  name: string;
  /** Current status of the check. */
  status: "pass" | "fail" | "pending";
  /** Human-readable detail of the result. */
  detail: string;
  /** Timestamp when check was last performed. */
  checkedAt: number;
}

/** Aggregate result of all pre-flight checks. */
export interface PreflightResult {
  /** Individual check results. */
  checks: PreflightCheck[];
  /** Overall status: pass (all passed), warn (some degraded), fail (blocking). */
  overallStatus: "pass" | "warn" | "fail";
}

/** Panel position on the page. */
export interface PanelPosition {
  x: number;
  y: number;
}

/** Time sync precision label for the sync indicator. */
export type SyncPrecisionLabel = "healthy" | "degraded" | "failed";
