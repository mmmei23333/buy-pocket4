/**
 * Checkout finite state machine (ARCHITECTURE.md Pattern 2).
 *
 * Models the multi-step Taobao checkout flow as an explicit FSM with defined
 * states, events, transitions, per-state timeout handling, and retry logic.
 *
 * @see ARCHITECTURE.md Pattern 2 for state machine design.
 * @see PITFALLS.md Pitfall 10 for why single-path checkout without state machine fails.
 */

import { FSMError } from "./errors.js";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** All possible states in the checkout flow. */
export type CheckoutState =
  | "IDLE"
  | "WAITING_FOR_TIME"
  | "SELECTING_CART_ITEMS"
  | "CLICKING_CHECKOUT"
  | "ON_CONFIRM_PAGE"
  | "CONFIRMING_ORDER"
  | "ON_PAYMENT_PAGE"
  | "PAYING"
  | "SUCCESS"
  | "FAILED_CAPTCHA"
  | "FAILED_RISK_CONTROL"
  | "FAILED_SESSION_EXPIRED"
  | "FAILED_TIMEOUT";

/** Events that drive state transitions. */
export type CheckoutEvent =
  | "TIME_REACHED"
  | "CART_CHECKBOXES_CHECKED"
  | "CHECKOUT_BUTTON_FOUND"
  | "CONFIRM_PAGE_LOADED"
  | "ORDER_SUBMITTED"
  | "PAYMENT_PAGE_LOADED"
  | "PAYMENT_COMPLETED"
  | "ERROR_TIMEOUT"
  | "ERROR_CAPTCHA"
  | "ERROR_RISK_CONTROL"
  | "ERROR_SESSION_EXPIRED"
  | "RESET";

/** Transition map: for each state, a partial map of event -> next state. */
export type TransitionMap = Record<CheckoutState, Partial<Record<CheckoutEvent, CheckoutState>>>;

// ---------------------------------------------------------------------------
// Transition table
// ---------------------------------------------------------------------------

/** Complete checkout FSM transition table. */
export const checkoutTransitions: TransitionMap = {
  IDLE: {
    TIME_REACHED: "WAITING_FOR_TIME",
  },
  WAITING_FOR_TIME: {
    TIME_REACHED: "SELECTING_CART_ITEMS",
    ERROR_TIMEOUT: "FAILED_TIMEOUT",
    RESET: "IDLE",
  },
  SELECTING_CART_ITEMS: {
    CART_CHECKBOXES_CHECKED: "CLICKING_CHECKOUT",
    ERROR_TIMEOUT: "FAILED_TIMEOUT",
  },
  CLICKING_CHECKOUT: {
    CONFIRM_PAGE_LOADED: "ON_CONFIRM_PAGE",
    ERROR_TIMEOUT: "FAILED_TIMEOUT",
  },
  ON_CONFIRM_PAGE: {
    ORDER_SUBMITTED: "CONFIRMING_ORDER",
    ERROR_CAPTCHA: "FAILED_CAPTCHA",
    ERROR_RISK_CONTROL: "FAILED_RISK_CONTROL",
  },
  CONFIRMING_ORDER: {
    PAYMENT_PAGE_LOADED: "ON_PAYMENT_PAGE",
    ERROR_RISK_CONTROL: "FAILED_RISK_CONTROL",
  },
  ON_PAYMENT_PAGE: {
    PAYMENT_COMPLETED: "PAYING",
    ERROR_CAPTCHA: "FAILED_CAPTCHA",
  },
  PAYING: {
    PAYMENT_COMPLETED: "SUCCESS",
    ERROR_TIMEOUT: "FAILED_TIMEOUT",
  },
  SUCCESS: {},
  FAILED_CAPTCHA: { RESET: "IDLE" },
  FAILED_RISK_CONTROL: { RESET: "IDLE" },
  FAILED_SESSION_EXPIRED: { RESET: "IDLE" },
  FAILED_TIMEOUT: { RESET: "IDLE" },
};

// ---------------------------------------------------------------------------
// FSM factory
// ---------------------------------------------------------------------------

/** Terminal states (the checkout has ended, one way or another). */
const TERMINAL_STATES: readonly CheckoutState[] = [
  "SUCCESS",
  "FAILED_CAPTCHA",
  "FAILED_RISK_CONTROL",
  "FAILED_SESSION_EXPIRED",
  "FAILED_TIMEOUT",
];

/** Options for createFSM(). */
export interface FSMOptions {
  /**
   * Called when an error event fires (timeout, invalid transition, retry exhausted).
   * Useful for logging, telemetry, or UI notifications.
   */
  onError?: (state: CheckoutState, event: CheckoutEvent, error: FSMError) => void;

  /** Maximum dwell time per non-terminal state in milliseconds. Default: 5000. */
  timeoutMs?: number;

  /** Maximum consecutive failed transitions before forcing FAILED_TIMEOUT. Default: 2. */
  maxRetries?: number;
}

/** An FSM instance returned by createFSM(). */
export interface FSMInstance {
  /** Return the current state. */
  getState(): CheckoutState;

  /**
   * Attempt a state transition.
   *
   * @throws {FSMError} If the event is not valid for the current state and
   *   retries have not been exhausted.
   *
   * @returns The new state after the transition.
   */
  transition(event: CheckoutEvent): CheckoutState;

  /** Return true if the event is valid for the current state. */
  canTransition(event: CheckoutEvent): boolean;

  /** Return true if the FSM is in a terminal state (SUCCESS or FAILED_*). */
  isTerminal(): boolean;

  /** Reset the FSM to IDLE, clearing any timeout and retry counter. */
  reset(): void;
}

/**
 * Create a new checkout FSM instance.
 *
 * @param options - Configuration for timeouts, retries, and error callbacks.
 * @returns An FSM instance with getState, transition, canTransition, isTerminal, and reset.
 *
 * @example
 * const fsm = createFSM({ timeoutMs: 3000, maxRetries: 1 });
 * fsm.transition("TIME_REACHED");
 * fsm.getState(); // "WAITING_FOR_TIME"
 */
export function createFSM(options: FSMOptions = {}): FSMInstance {
  const { onError, timeoutMs = 5000, maxRetries = 2 } = options;

  let state: CheckoutState = "IDLE";
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let retryCount = 0;

  /** Clear the current per-state timeout, if any. */
  function clearTimer(): void {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  }

  /** Start a per-state timeout that auto-fires ERROR_TIMEOUT on expiry. */
  function startTimer(): void {
    clearTimer();
    timeoutId = setTimeout(() => {
      // Attempt the ERROR_TIMEOUT transition. If it is valid for the current
      // state the FSM transitions normally. If invalid, transition() handles
      // retry counting and may force FAILED_TIMEOUT.
      try {
        transition("ERROR_TIMEOUT");
      } catch {
        // transition() already handled the state change + error notification.
        // Swallow here so the setTimeout callback does not crash.
      }
    }, timeoutMs) as unknown as ReturnType<typeof setTimeout>;
  }

  /**
   * Attempt a state transition.
   *
   * @throws {FSMError} if the transition is invalid and retries remain.
   */
  function transition(event: CheckoutEvent): CheckoutState {
    const nextState = checkoutTransitions[state]?.[event];

    if (nextState === undefined) {
      // Invalid transition.
      retryCount++;
      const code =
        retryCount > maxRetries ? "FSM_MAX_RETRIES_EXCEEDED" : "FSM_INVALID_TRANSITION";
      const error = new FSMError(
        `Invalid transition: event "${event}" is not allowed from state "${state}"`,
        code,
      );

      if (retryCount > maxRetries) {
        // Force transition to FAILED_TIMEOUT — the FSM is exhausted.
        clearTimer();
        state = "FAILED_TIMEOUT";
        if (onError) {
          onError(
            state,
            event,
            new FSMError(
              `Max retries (${maxRetries}) exceeded — forced FAILED_TIMEOUT`,
              "FSM_MAX_RETRIES_EXCEEDED",
            ),
          );
        }
      }

      throw error;
    }

    // Valid transition: reset retry counter, clear timer, update state.
    retryCount = 0;
    clearTimer();
    state = nextState;

    // Start a fresh timeout for active (non-terminal, non-idle) states.
    if (state !== "IDLE" && !(TERMINAL_STATES as readonly string[]).includes(state)) {
      startTimer();
    }

    return state;
  }

  return {
    getState: () => state,

    transition,

    canTransition(event: CheckoutEvent): boolean {
      return checkoutTransitions[state]?.[event] !== undefined;
    },

    isTerminal(): boolean {
      return (TERMINAL_STATES as readonly string[]).includes(state);
    },

    reset(): void {
      clearTimer();
      retryCount = 0;
      state = "IDLE";
    },
  };
}
