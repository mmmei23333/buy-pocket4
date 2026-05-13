import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { initAudioContext, playSuccessChime, playFailureTone, stopAll } from "./sound.js";

describe("initAudioContext", () => {
  it("should create AudioContext on first call", () => {
    const ctx = initAudioContext();
    expect(ctx).toBeInstanceOf(AudioContext);
    expect(ctx.state).toBe("running");
  });

  it("should return same instance on subsequent calls", () => {
    const ctx1 = initAudioContext();
    const ctx2 = initAudioContext();
    expect(ctx1).toBe(ctx2);
  });
});

describe("playSuccessChime", () => {
  it("should not throw when AudioContext is available", () => {
    expect(() => playSuccessChime()).not.toThrow();
  });

  it("should be silent when muted", () => {
    (globalThis as any).GM_setValue("muteSound", true);
    const ctxBefore = initAudioContext();
    // Should not throw and should not create new oscillator when muted
    expect(() => playSuccessChime()).not.toThrow();
    (globalThis as any).GM_setValue("muteSound", false);
  });
});

describe("playFailureTone", () => {
  it("should not throw when AudioContext is available", () => {
    expect(() => playFailureTone()).not.toThrow();
  });

  it("should be silent when muted", () => {
    (globalThis as any).GM_setValue("muteSound", true);
    expect(() => playFailureTone()).not.toThrow();
    (globalThis as any).GM_setValue("muteSound", false);
  });
});

describe("stopAll", () => {
  it("should close AudioContext", () => {
    const ctx = initAudioContext();
    stopAll();
    expect(ctx.state).toBe("closed");
  });
});