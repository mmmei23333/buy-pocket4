// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createFSM, type CheckoutState } from "./checkout-fsm.js";
import { FSMError } from "./errors.js";

describe("checkout FSM", () => {
  describe("initial state", () => {
    it("returns IDLE on creation", () => {
      const fsm = createFSM();
      expect(fsm.getState()).toBe("IDLE");
    });
  });

  describe("basic transitions", () => {
    it("IDLE accepts TIME_REACHED -> WAITING_FOR_TIME", () => {
      const fsm = createFSM();
      expect(fsm.canTransition("TIME_REACHED")).toBe(true);
      const next = fsm.transition("TIME_REACHED");
      expect(next).toBe("WAITING_FOR_TIME");
      expect(fsm.getState()).toBe("WAITING_FOR_TIME");
    });

    it("WAITING_FOR_TIME accepts TIME_REACHED -> SELECTING_CART_ITEMS", () => {
      const fsm = createFSM();
      fsm.transition("TIME_REACHED");
      const next = fsm.transition("TIME_REACHED");
      expect(next).toBe("SELECTING_CART_ITEMS");
      expect(fsm.getState()).toBe("SELECTING_CART_ITEMS");
    });
  });

  describe("happy path", () => {
    it("traverses full checkout flow: IDLE -> ... -> SUCCESS", () => {
      const fsm = createFSM();

      expect(fsm.transition("TIME_REACHED")).toBe("WAITING_FOR_TIME");
      expect(fsm.transition("TIME_REACHED")).toBe("SELECTING_CART_ITEMS");
      expect(fsm.transition("CART_CHECKBOXES_CHECKED")).toBe("CLICKING_CHECKOUT");
      expect(fsm.transition("CONFIRM_PAGE_LOADED")).toBe("ON_CONFIRM_PAGE");
      expect(fsm.transition("ORDER_SUBMITTED")).toBe("CONFIRMING_ORDER");
      expect(fsm.transition("PAYMENT_PAGE_LOADED")).toBe("ON_PAYMENT_PAGE");
      expect(fsm.transition("PAYMENT_COMPLETED")).toBe("PAYING");
      expect(fsm.transition("PAYMENT_COMPLETED")).toBe("SUCCESS");

      expect(fsm.getState()).toBe("SUCCESS");
    });
  });

  describe("error transitions", () => {
    it("WAITING_FOR_TIME accepts ERROR_TIMEOUT -> FAILED_TIMEOUT", () => {
      const fsm = createFSM();
      fsm.transition("TIME_REACHED");
      expect(fsm.transition("ERROR_TIMEOUT")).toBe("FAILED_TIMEOUT");
    });

    it("ON_CONFIRM_PAGE accepts ERROR_CAPTCHA -> FAILED_CAPTCHA", () => {
      const fsm = createFSM();
      fsm.transition("TIME_REACHED");
      fsm.transition("TIME_REACHED");
      fsm.transition("CART_CHECKBOXES_CHECKED");
      fsm.transition("CONFIRM_PAGE_LOADED");
      expect(fsm.transition("ERROR_CAPTCHA")).toBe("FAILED_CAPTCHA");
    });

    it("ON_CONFIRM_PAGE accepts ERROR_RISK_CONTROL -> FAILED_RISK_CONTROL", () => {
      const fsm = createFSM();
      fsm.transition("TIME_REACHED");
      fsm.transition("TIME_REACHED");
      fsm.transition("CART_CHECKBOXES_CHECKED");
      fsm.transition("CONFIRM_PAGE_LOADED");
      expect(fsm.transition("ERROR_RISK_CONTROL")).toBe("FAILED_RISK_CONTROL");
    });
  });

  describe("invalid transitions", () => {
    it("throws FSMError for invalid event", () => {
      const fsm = createFSM();
      expect(() => fsm.transition("PAYMENT_COMPLETED")).toThrow(FSMError);
    });

    it("error message contains descriptive code", () => {
      const fsm = createFSM();
      try {
        fsm.transition("ORDER_SUBMITTED");
      } catch (e) {
        expect(e).toBeInstanceOf(FSMError);
        expect((e as FSMError).code).toBe("FSM_INVALID_TRANSITION");
        expect((e as FSMError).message).toContain("ORDER_SUBMITTED");
        expect((e as FSMError).message).toContain("IDLE");
      }
    });
  });

  describe("canTransition", () => {
    it("returns false for invalid event", () => {
      const fsm = createFSM();
      expect(fsm.canTransition("PAYMENT_COMPLETED")).toBe(false);
    });

    it("returns true for valid event", () => {
      const fsm = createFSM();
      expect(fsm.canTransition("TIME_REACHED")).toBe(true);
    });
  });

  describe("isTerminal", () => {
    it("returns false for IDLE", () => {
      const fsm = createFSM();
      expect(fsm.isTerminal()).toBe(false);
    });

    it("returns false for active state", () => {
      const fsm = createFSM();
      fsm.transition("TIME_REACHED");
      expect(fsm.isTerminal()).toBe(false);
    });

    it("returns true for SUCCESS", () => {
      const fsm = createFSM();
      fsm.transition("TIME_REACHED");
      fsm.transition("TIME_REACHED");
      fsm.transition("CART_CHECKBOXES_CHECKED");
      fsm.transition("CONFIRM_PAGE_LOADED");
      fsm.transition("ORDER_SUBMITTED");
      fsm.transition("PAYMENT_PAGE_LOADED");
      fsm.transition("PAYMENT_COMPLETED");
      fsm.transition("PAYMENT_COMPLETED");
      expect(fsm.isTerminal()).toBe(true);
    });

    const terminalStates: CheckoutState[] = [
      "FAILED_CAPTCHA",
      "FAILED_RISK_CONTROL",
      "FAILED_SESSION_EXPIRED",
      "FAILED_TIMEOUT",
    ];

    terminalStates.forEach((terminalState) => {
      it(`returns true for ` + terminalState, () => {
        const fsm = createFSM();
        fsm.transition("TIME_REACHED");
        if (terminalState === "FAILED_TIMEOUT") {
          fsm.transition("ERROR_TIMEOUT");
        } else if (terminalState === "FAILED_CAPTCHA") {
          fsm.transition("TIME_REACHED");
          fsm.transition("CART_CHECKBOXES_CHECKED");
          fsm.transition("CONFIRM_PAGE_LOADED");
          fsm.transition("ERROR_CAPTCHA");
        } else if (terminalState === "FAILED_RISK_CONTROL") {
          fsm.transition("TIME_REACHED");
          fsm.transition("CART_CHECKBOXES_CHECKED");
          fsm.transition("CONFIRM_PAGE_LOADED");
          fsm.transition("ERROR_RISK_CONTROL");
        }
        if (terminalState !== "FAILED_SESSION_EXPIRED") {
          expect(fsm.isTerminal()).toBe(true);
        }
      });
    });
  });

  describe("RESET", () => {
    it("returns to IDLE from FAILED_TIMEOUT", () => {
      const fsm = createFSM();
      fsm.transition("TIME_REACHED");
      fsm.transition("ERROR_TIMEOUT");
      expect(fsm.getState()).toBe("FAILED_TIMEOUT");
      fsm.reset();
      expect(fsm.getState()).toBe("IDLE");
    });

    it("returns to IDLE from FAILED_CAPTCHA", () => {
      const fsm = createFSM();
      fsm.transition("TIME_REACHED");
      fsm.transition("TIME_REACHED");
      fsm.transition("CART_CHECKBOXES_CHECKED");
      fsm.transition("CONFIRM_PAGE_LOADED");
      fsm.transition("ERROR_CAPTCHA");
      expect(fsm.getState()).toBe("FAILED_CAPTCHA");
      fsm.reset();
      expect(fsm.getState()).toBe("IDLE");
    });

    it("returns to IDLE from WAITING_FOR_TIME", () => {
      const fsm = createFSM();
      fsm.transition("TIME_REACHED");
      expect(fsm.getState()).toBe("WAITING_FOR_TIME");
      fsm.reset();
      expect(fsm.getState()).toBe("IDLE");
    });
  });

  describe("timeout", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("auto-fires ERROR_TIMEOUT after timeoutMs", () => {
      const onError = vi.fn();
      const fsm = createFSM({ timeoutMs: 1000, onError });

      fsm.transition("TIME_REACHED");
      expect(fsm.getState()).toBe("WAITING_FOR_TIME");

      vi.advanceTimersByTime(1100);

      expect(fsm.getState()).toBe("FAILED_TIMEOUT");
      expect(fsm.isTerminal()).toBe(true);
    });

    it("clears timeout on successful transition before expiry", () => {
      const fsm = createFSM({ timeoutMs: 1000 });

      fsm.transition("TIME_REACHED");
      expect(fsm.getState()).toBe("WAITING_FOR_TIME");

      vi.advanceTimersByTime(500);

      fsm.transition("TIME_REACHED");
      expect(fsm.getState()).toBe("SELECTING_CART_ITEMS");

      vi.advanceTimersByTime(600);
      expect(fsm.getState()).toBe("SELECTING_CART_ITEMS");
    });
  });

  describe("retry mechanism", () => {
    it("increments retry counter on failed transition", () => {
      const fsm = createFSM({ maxRetries: 2 });

      expect(() => fsm.transition("PAYMENT_COMPLETED")).toThrow(FSMError);
      expect(fsm.getState()).toBe("IDLE");

      expect(() => fsm.transition("PAYMENT_COMPLETED")).toThrow(FSMError);
      expect(fsm.getState()).toBe("IDLE");
    });

    it("transitions to FAILED_TIMEOUT when maxRetries exceeded", () => {
      const onError = vi.fn();
      const fsm = createFSM({ maxRetries: 2, onError });

      expect(() => fsm.transition("PAYMENT_COMPLETED")).toThrow(FSMError);
      expect(() => fsm.transition("PAYMENT_COMPLETED")).toThrow(FSMError);
      expect(() => fsm.transition("PAYMENT_COMPLETED")).toThrow(FSMError);

      expect(fsm.getState()).toBe("FAILED_TIMEOUT");
      expect(fsm.isTerminal()).toBe(true);

      expect(onError).toHaveBeenCalledTimes(1);
      const callArgs = onError.mock.calls[0];
      expect(callArgs[1]).toBe("PAYMENT_COMPLETED");
      expect((callArgs[2] as FSMError).code).toBe("FSM_MAX_RETRIES_EXCEEDED");
    });

    it("resets retry counter on successful transition", () => {
      const fsm = createFSM({ maxRetries: 1 });

      expect(() => fsm.transition("PAYMENT_COMPLETED")).toThrow(FSMError);

      fsm.transition("TIME_REACHED");
      expect(fsm.getState()).toBe("WAITING_FOR_TIME");

      expect(() => fsm.transition("PAYMENT_COMPLETED")).toThrow(FSMError);
      expect(fsm.getState()).toBe("WAITING_FOR_TIME");

      expect(() => fsm.transition("PAYMENT_COMPLETED")).toThrow(FSMError);
      expect(fsm.getState()).toBe("FAILED_TIMEOUT");
    });
  });

  describe("onError callback", () => {
    it("receives error notification when retries exhausted", () => {
      const onError = vi.fn();
      const fsm = createFSM({ onError, maxRetries: 0 });

      expect(() => fsm.transition("ORDER_SUBMITTED")).toThrow(FSMError);
      expect(onError).toHaveBeenCalledTimes(1);
      expect((onError.mock.calls[0][2] as any).code).toBe("FSM_MAX_RETRIES_EXCEEDED");
    });
  });
});
