/**
 * D-16: Custom error hierarchy for @taobao-snipe/core.
 *
 * All thrown errors in the core library inherit from SnipeError.
 * Each carries a machine-readable `code` for UI-level user-facing messages.
 * Error messages must not leak sensitive data (no tokens, no PII, no Taobao session data).
 */

export class SnipeError extends Error {
  readonly code: string;
  constructor(name: string, message: string, code: string) {
    super(message);
    this.name = name;
    this.code = code;
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export class FSMError extends SnipeError {
  constructor(message: string, code: string) {
    super("FSMError", message, code);
  }
}

export class SelectorError extends SnipeError {
  readonly selectorChain?: string[];
  constructor(message: string, code: string, selectorChain?: string[]) {
    super("SelectorError", message, code);
    if (selectorChain) {
      this.selectorChain = selectorChain;
    }
  }
}

export class TimeSyncError extends SnipeError {
  readonly precisionMs?: number;
  constructor(message: string, code: string, precisionMs?: number) {
    super("TimeSyncError", message, code);
    if (precisionMs !== undefined) {
      this.precisionMs = precisionMs;
    }
  }
}
