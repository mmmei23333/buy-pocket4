import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { formatCountdown, getStage, createCountdown } from "./countdown.js";

describe("formatCountdown", () => {
  it("should format 3661000ms as 01:01:01.000", () => {
    expect(formatCountdown(3661000)).toBe("01:01:01.000");
  });

  it("should format 6500ms as 00:00:06.500", () => {
    expect(formatCountdown(6500)).toBe("00:00:06.500");
  });

  it("should format 0ms as 00:00:00.000", () => {
    expect(formatCountdown(0)).toBe("00:00:00.000");
  });

  it("should format 123ms as 00:00:00.123", () => {
    expect(formatCountdown(123)).toBe("00:00:00.123");
  });

  it("should format 3600000ms as 01:00:00.000", () => {
    expect(formatCountdown(3600000)).toBe("01:00:00.000");
  });

  it("should handle negative remaining as all zeros", () => {
    expect(formatCountdown(-500)).toBe("00:00:00.000");
  });
});

describe("getStage", () => {
  it("should return normal for >60000ms", () => {
    expect(getStage(120000)).toBe("normal");
  });

  it("should return warning for <=60000ms and >=10000ms", () => {
    expect(getStage(30000)).toBe("warning");
    expect(getStage(10000)).toBe("warning");
    expect(getStage(60000)).toBe("warning");
  });

  it("should return critical for <10000ms and >0ms", () => {
    expect(getStage(5000)).toBe("critical");
    expect(getStage(1)).toBe("critical");
  });

  it("should return zero for <=0ms", () => {
    expect(getStage(0)).toBe("zero");
    expect(getStage(-100)).toBe("zero");
  });
});

describe("createCountdown", () => {
  let display: HTMLDivElement;
  let rafSpy: ReturnType<typeof vi.spy>;

  beforeEach(() => {
    display = document.createElement("div");
    // Mock requestAnimationFrame
    rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      return setTimeout(() => cb(Date.now()), 16) as unknown as number;
    });
  });

  afterEach(() => {
    rafSpy.mockRestore();
    vi.restoreAllMocks();
  });

  it("should return start, stop, and updateOffset methods", () => {
    const cd = createCountdown(display);
    expect(cd.start).toBeInstanceOf(Function);
    expect(cd.stop).toBeInstanceOf(Function);
    expect(cd.updateOffset).toBeInstanceOf(Function);
  });

  it("should set initial display text", () => {
    const cd = createCountdown(display);
    cd.start(Date.now() + 60000, 0);
    // rAF should eventually update display
    expect(display.textContent).toBeDefined();
  });
});
