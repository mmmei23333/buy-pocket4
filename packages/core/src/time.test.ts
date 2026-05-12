import { describe, it, expect } from "vitest";
import { getMonotonicTime, getLocalTime, computeLocalOffset, getEffectiveTime } from "./time.js";
import type { TimeSyncState } from "./time.js";

describe("Time utilities", () => {
  it("getMonotonicTime() returns a number", () => {
    const t = getMonotonicTime();
    expect(typeof t).toBe("number");
    expect(t).toBeGreaterThan(0);
  });

  it("getMonotonicTime() is monotonically increasing", () => {
    const t1 = getMonotonicTime();
    const t2 = getMonotonicTime();
    expect(t2).toBeGreaterThanOrEqual(t1);
  });

  it("getLocalTime() returns a number close to Date.now()", () => {
    const before = Date.now();
    const t = getLocalTime();
    const after = Date.now();
    expect(t).toBeGreaterThanOrEqual(before);
    expect(t).toBeLessThanOrEqual(after);
  });

  it("computeLocalOffset(1000, 900) returns 100 (server ahead)", () => {
    expect(computeLocalOffset(1000, 900)).toBe(100);
  });

  it("computeLocalOffset(900, 1000) returns -100 (local ahead)", () => {
    expect(computeLocalOffset(900, 1000)).toBe(-100);
  });

  it("computeLocalOffset returns 0 when clocks are aligned", () => {
    expect(computeLocalOffset(500, 500)).toBe(0);
  });

  it("getEffectiveTime with offset 500 approx equals Date.now() + 500", () => {
    const before = Date.now() + 500;
    const effective = getEffectiveTime(500);
    const after = Date.now() + 500;
    // Allow 50ms tolerance for execution time
    expect(effective).toBeGreaterThanOrEqual(before - 50);
    expect(effective).toBeLessThanOrEqual(after + 50);
  });

  it("getEffectiveTime with offset -200 approx equals Date.now() - 200", () => {
    const before = Date.now() - 200;
    const effective = getEffectiveTime(-200);
    const after = Date.now() - 200;
    expect(effective).toBeGreaterThanOrEqual(before - 50);
    expect(effective).toBeLessThanOrEqual(after + 50);
  });

  it("TimeSyncState interface can be constructed with all required fields", () => {
    const now = Date.now();
    const state: TimeSyncState = {
      serverTime: now + 100,
      localOffset: 100,
      precisionMs: 25,
      lastSyncAt: now,
    };
    expect(state.serverTime).toBe(now + 100);
    expect(state.localOffset).toBe(100);
    expect(state.precisionMs).toBe(25);
    expect(state.lastSyncAt).toBe(now);
  });
});
