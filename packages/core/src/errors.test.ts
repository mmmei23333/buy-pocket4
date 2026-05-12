import { describe, it, expect } from "vitest";
import { SnipeError, FSMError, SelectorError, TimeSyncError } from "./errors.js";

describe("SnipeError hierarchy", () => {
  it("SnipeError base class is instanceof Error and has code property", () => {
    const err = new SnipeError("TestError", "test message", "TEST_CODE");
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(SnipeError);
    expect(err.name).toBe("TestError");
    expect(err.message).toBe("test message");
    expect(err.code).toBe("TEST_CODE");
  });

  it("FSMError is instanceof SnipeError and instanceof Error, name is FSMError", () => {
    const err = new FSMError("state timeout", "FSM_TIMEOUT");
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(SnipeError);
    expect(err).toBeInstanceOf(FSMError);
    expect(err.name).toBe("FSMError");
    expect(err.code).toBe("FSM_TIMEOUT");
    expect(err.message).toBe("state timeout");
  });

  it("SelectorError has selectorChain property when provided", () => {
    const err = new SelectorError("not found", "SELECTOR_NOT_FOUND", ["[data-spm=btn]", ".buy-btn"]);
    expect(err.name).toBe("SelectorError");
    expect(err.code).toBe("SELECTOR_NOT_FOUND");
    expect(err.selectorChain).toEqual(["[data-spm=btn]", ".buy-btn"]);
  });

  it("SelectorError omits selectorChain when not provided", () => {
    const err = new SelectorError("not found", "SELECTOR_NOT_FOUND");
    expect(err.selectorChain).toBeUndefined();
  });

  it("TimeSyncError has precisionMs property when provided", () => {
    const err = new TimeSyncError("sync failed", "TIME_SYNC_FAILED", 150);
    expect(err.name).toBe("TimeSyncError");
    expect(err.code).toBe("TIME_SYNC_FAILED");
    expect(err.precisionMs).toBe(150);
  });

  it("TimeSyncError omits precisionMs when not provided", () => {
    const err = new TimeSyncError("sync failed", "TIME_SYNC_FAILED");
    expect(err.precisionMs).toBeUndefined();
  });

  it("Error codes are preserved through catch/throw", () => {
    try {
      throw new FSMError("bad transition", "FSM_INVALID_TRANSITION");
    } catch (e) {
      expect(e).toBeInstanceOf(FSMError);
      if (e instanceof FSMError) {
        expect(e.code).toBe("FSM_INVALID_TRANSITION");
        expect(e.message).toBe("bad transition");
      }
    }
  });

  it("Stack traces include the error class name", () => {
    const err = new SelectorError("element missing", "SELECTOR_NOT_FOUND", [".checkout"]);
    expect(err.stack).toBeDefined();
    expect(err.stack).toContain("SelectorError");
  });
});
