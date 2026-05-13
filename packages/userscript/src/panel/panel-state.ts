import { PanelState } from "../types.js";

/**
 * Events that drive panel state transitions.
 */
export type PanelEvent =
  | "ONBOARDING_DISMISSED"
  | "CONFIG_EXPANDED"
  | "CONFIG_COLLAPSED"
  | "CONFIG_VALID"
  | "CONFIG_INVALID"
  | "SYNC_HEALTHY"
  | "SYNC_DEGRADED"
  | "T_MINUS_5MIN"
  | "SNIPING_START"
  | "SNIPING_SUCCESS"
  | "SNIPING_FAILED"
  | "STOP_CLICKED"
  | "RESET";

/**
 * Transition map: for each state, which events lead to which states.
 */
const TRANSITIONS: Record<PanelState, Partial<Record<PanelEvent, PanelState>>> = {
  [PanelState.FIRST_INSTALL]: {
    ONBOARDING_DISMISSED: PanelState.CONFIGURING,
  },
  [PanelState.IDLE]: {
    CONFIG_EXPANDED: PanelState.CONFIGURING,
  },
  [PanelState.CONFIGURING]: {
    CONFIG_COLLAPSED: PanelState.IDLE,
    CONFIG_VALID: PanelState.ARMED,
    CONFIG_INVALID: PanelState.CONFIGURING,
  },
  [PanelState.ARMED]: {
    CONFIG_EXPANDED: PanelState.CONFIGURING,
    T_MINUS_5MIN: PanelState.PRE_FLIGHT,
    STOP_CLICKED: PanelState.STOPPED,
  },
  [PanelState.PRE_FLIGHT]: {
    SNIPING_START: PanelState.SNIPING,
    STOP_CLICKED: PanelState.STOPPED,
  },
  [PanelState.SNIPING]: {
    SNIPING_SUCCESS: PanelState.SUCCESS,
    SNIPING_FAILED: PanelState.FAILED,
  },
  [PanelState.SUCCESS]: {
    RESET: PanelState.IDLE,
  },
  [PanelState.FAILED]: {
    RESET: PanelState.IDLE,
  },
  [PanelState.STOPPED]: {
    RESET: PanelState.IDLE,
  },
};

export interface PanelStateMachine {
  getState(): PanelState;
  transition(event: PanelEvent): PanelState;
  canTransition(event: PanelEvent): boolean;
}

/**
 * Create a panel state machine with the given initial state.
 */
export function createPanelStateMachine(
  initialState: PanelState,
): PanelStateMachine {
  let currentState = initialState;

  return {
    getState(): PanelState {
      return currentState;
    },

    transition(event: PanelEvent): PanelState {
      const allowed = TRANSITIONS[currentState];
      const nextState = allowed?.[event];

      if (nextState === undefined) {
        // Invalid transition — silently stay in current state for non-critical events
        // like SYNC_HEALTHY/SYNC_DEGRADED which don't change state
        return currentState;
      }

      currentState = nextState;
      return currentState;
    },

    canTransition(event: PanelEvent): boolean {
      const allowed = TRANSITIONS[currentState];
      return allowed?.[event] !== undefined;
    },
  };
}
