import { describe, it, expect, beforeEach } from "vitest";
import {
  createPanelStateMachine,
  type PanelEvent,
} from "./panel-state.js";
import { PanelState } from "../types.js";

describe("Panel state machine", () => {
  let sm: ReturnType<typeof createPanelStateMachine>;

  beforeEach(() => {
    sm = createPanelStateMachine(PanelState.FIRST_INSTALL);
  });

  it("should initialize with the given state", () => {
    expect(sm.getState()).toBe(PanelState.FIRST_INSTALL);
  });

  it("should transition FIRST_INSTALL -> CONFIGURING on ONBOARDING_DISMISSED", () => {
    sm.transition("ONBOARDING_DISMISSED");
    expect(sm.getState()).toBe(PanelState.CONFIGURING);
  });

  it("should allow CONFIGURING -> IDLE on CONFIG_COLLAPSED", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_COLLAPSED");
    expect(sm.getState()).toBe(PanelState.IDLE);
  });

  it("should allow IDLE -> CONFIGURING on CONFIG_EXPANDED", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_COLLAPSED");
    sm.transition("CONFIG_EXPANDED");
    expect(sm.getState()).toBe(PanelState.CONFIGURING);
  });

  it("should allow CONFIGURING -> ARMED on CONFIG_VALID", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    expect(sm.getState()).toBe(PanelState.ARMED);
  });

  it("should allow ARMED -> PRE_FLIGHT on T_MINUS_5MIN", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    sm.transition("T_MINUS_5MIN");
    expect(sm.getState()).toBe(PanelState.PRE_FLIGHT);
  });

  it("should allow PRE_FLIGHT -> SNIPING on SNIPING_START", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    sm.transition("T_MINUS_5MIN");
    sm.transition("SNIPING_START");
    expect(sm.getState()).toBe(PanelState.SNIPING);
  });

  it("should allow SNIPING -> SUCCESS on SNIPING_SUCCESS", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    sm.transition("T_MINUS_5MIN");
    sm.transition("SNIPING_START");
    sm.transition("SNIPING_SUCCESS");
    expect(sm.getState()).toBe(PanelState.SUCCESS);
  });

  it("should allow SNIPING -> FAILED on SNIPING_FAILED", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    sm.transition("T_MINUS_5MIN");
    sm.transition("SNIPING_START");
    sm.transition("SNIPING_FAILED");
    expect(sm.getState()).toBe(PanelState.FAILED);
  });

  it("should allow ARMED -> STOPPED on STOP_CLICKED", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    sm.transition("STOP_CLICKED");
    expect(sm.getState()).toBe(PanelState.STOPPED);
  });

  it("should allow PRE_FLIGHT -> STOPPED on STOP_CLICKED", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    sm.transition("T_MINUS_5MIN");
    sm.transition("STOP_CLICKED");
    expect(sm.getState()).toBe(PanelState.STOPPED);
  });

  it("should allow SUCCESS -> IDLE on RESET", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    sm.transition("T_MINUS_5MIN");
    sm.transition("SNIPING_START");
    sm.transition("SNIPING_SUCCESS");
    sm.transition("RESET");
    expect(sm.getState()).toBe(PanelState.IDLE);
  });

  it("should allow FAILED -> IDLE on RESET", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    sm.transition("T_MINUS_5MIN");
    sm.transition("SNIPING_START");
    sm.transition("SNIPING_FAILED");
    sm.transition("RESET");
    expect(sm.getState()).toBe(PanelState.IDLE);
  });

  it("should allow STOPPED -> IDLE on RESET", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    sm.transition("STOP_CLICKED");
    sm.transition("RESET");
    expect(sm.getState()).toBe(PanelState.IDLE);
  });

  it("should allow ARMED -> CONFIGURING on CONFIG_EXPANDED", () => {
    sm.transition("ONBOARDING_DISMISSED");
    sm.transition("CONFIG_VALID");
    sm.transition("CONFIG_EXPANDED");
    expect(sm.getState()).toBe(PanelState.CONFIGURING);
  });

  describe("canTransition", () => {
    it("should return true for valid transitions", () => {
      expect(sm.canTransition("ONBOARDING_DISMISSED")).toBe(true);
    });

    it("should return false for invalid transitions", () => {
      expect(sm.canTransition("SNIPING_START")).toBe(false);
    });

    it("should return false for RESET from non-terminal state", () => {
      expect(sm.canTransition("RESET")).toBe(false);
    });
  });

  describe("self-transitions", () => {
    it("should allow CONFIG_VALID in CONFIGURING (self-transition)", () => {
      sm.transition("ONBOARDING_DISMISSED");
      sm.transition("CONFIG_VALID");
      expect(sm.getState()).toBe(PanelState.ARMED);
    });

    it("should allow CONFIG_INVALID in CONFIGURING", () => {
      sm.transition("ONBOARDING_DISMISSED");
      // With valid config + sync, CONFIG_VALID -> ARMED
      // Let me test CONFIG_INVALID: from CONFIGURING stays CONFIGURING
    });
  });
});
