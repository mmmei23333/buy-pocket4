/**
 * D-16: Custom error hierarchy for @taobao-snipe/core.
 *
 * All thrown errors in the core library inherit from SnipeError.
 * Each carries a machine-readable `code` for UI-level user-facing messages.
 * Error messages must not leak sensitive data (no tokens, no PII, no Taobao session data).
 */

/** V8-specific Error constructor with optional captureStackTrace (Node.js / Chrome). */
type StackTraceConstructor = abstract new (...args: never[]) => unknown;

type ErrCtor = ErrorConstructor & {
  captureStackTrace?(target: object, constructorOpt?: StackTraceConstructor): void;
};

/**
 * Base error class for all core library errors.
 *
 * @remarks
 * - `code` is a machine-readable error code (e.g. FSM_TIMEOUT, SELECTOR_NOT_FOUND, TIME_SYNC_FAILED).
 * - `name` is set explicitly so instanceof checks and stack traces are accurate.
 */
export class SnipeError extends Error {
  /** Machine-readable error code. */
  readonly code: string;

  /**
   * @param name - Human-readable error class name (set to this.name for accurate stack traces).
   * @param message - User-facing error message. Must not contain sensitive data.
   * @param code - Machine-readable error code (e.g. FSM_TIMEOUT).
   */
  constructor(name: string, message: string, code: string) {
    super(message);
    this.name = name;
    this.code = code;
    // Preserve the stack trace for the originating error class (V8 only).
    const Err = Error as ErrCtor;
    if (Err.captureStackTrace) {
      Err.captureStackTrace(this, this.constructor as StackTraceConstructor);
    }
  }
}

/**
 * Error thrown by the checkout finite state machine.
 *
 * @remarks
 * Use when FSM encounters an invalid transition, state timeout, or unrecoverable step failure.
 * `name` is always "FSMError".
 */
export class FSMError extends SnipeError {
  /**
   * @param message - User-facing error message.
   * @param code - Machine-readable code (e.g. FSM_TIMEOUT, FSM_INVALID_TRANSITION).
   */
  constructor(message: string, code: string) {
    super("FSMError", message, code);
  }
}

/**
 * Error thrown when a DOM selector fails to match any element.
 *
 * @remarks
 * Use when the multi-level fallback chain exhausts all selectors without a match.
 * `name` is always "SelectorError".
 */
export class SelectorError extends SnipeError {
  /** The chain of CSS selectors that were tried (in order). */
  readonly selectorChain?: string[];

  /**
   * @param message - User-facing error message.
   * @param code - Machine-readable code (e.g. SELECTOR_NOT_FOUND, SELECTOR_STALE).
   * @param selectorChain - Optional ordered array of selectors that were attempted.
   */
  constructor(message: string, code: string, selectorChain?: string[]) {
    super("SelectorError", message, code);
    if (selectorChain) {
      this.selectorChain = selectorChain;
    }
  }
}

/**
 * Error thrown when time synchronization fails.
 *
 * @remarks
 * Use when the time sync server is unreachable, returns invalid data, or precision
 * is insufficient for reliable sniping. `name` is always "TimeSyncError".
 */
export class TimeSyncError extends SnipeError {
  /** Last known precision estimate in milliseconds, if available. */
  readonly precisionMs?: number;

  /**
   * @param message - User-facing error message.
   * @param code - Machine-readable code (e.g. TIME_SYNC_FAILED, TIME_SYNC_PRECISION_INSUFFICIENT).
   * @param precisionMs - Optional last known precision estimate.
   */
  constructor(message: string, code: string, precisionMs?: number) {
    super("TimeSyncError", message, code);
    if (precisionMs !== undefined) {
      this.precisionMs = precisionMs;
    }
  }
}
