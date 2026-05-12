// @vitest-environment jsdom

import { describe, it, expect } from "vitest";
import {
  maskWebdriver,
  maskChromeRuntime,
  randomizeClick,
  createHumanMouseEvent,
  exponentialDelay,
  generateClickTrajectory,
} from "./anti-detect.js";

describe("maskWebdriver", () => {
  it("returns boolean", () => {
    const result = maskWebdriver();
    expect(typeof result).toBe("boolean");
  });

  it("returns true in normal jsdom (webdriver undefined)", () => {
    // In jsdom, navigator.webdriver is undefined by default.
    expect(maskWebdriver()).toBe(true);
  });
});

describe("maskChromeRuntime", () => {
  it("does not throw", () => {
    expect(() => maskChromeRuntime()).not.toThrow();
  });

  it("returns undefined (no-op)", () => {
    expect(maskChromeRuntime()).toBeUndefined();
  });
});

describe("randomizeClick", () => {
  it("returns coordinates within spreadPx of element center", () => {
    const div = document.createElement("div");
    // Set a known bounding rect via jsdom.
    Object.defineProperty(div, "getBoundingClientRect", {
      value: () => ({
        left: 100,
        top: 200,
        right: 300,
        bottom: 250,
        width: 200,
        height: 50,
        x: 100,
        y: 200,
        toJSON: () => {},
      }),
      configurable: true,
    });

    const coords = randomizeClick(div, 15);
    // Center is (200, 225). With spreadPx=15, coords should be within [185, 215]
    // and [210, 240] respectively, clamped to element bounds.
    expect(coords.clientX).toBeGreaterThanOrEqual(100);
    expect(coords.clientX).toBeLessThanOrEqual(300);
    expect(coords.clientY).toBeGreaterThanOrEqual(200);
    expect(coords.clientY).toBeLessThanOrEqual(250);

    // Should be near center +/- spreadPx
    const centerX = 200;
    const centerY = 225;
    expect(Math.abs(coords.clientX - centerX)).toBeLessThanOrEqual(15 + 1); // +1 for rounding
    expect(Math.abs(coords.clientY - centerY)).toBeLessThanOrEqual(15 + 1);
  });
});

describe("createHumanMouseEvent", () => {
  it("creates MouseEvent with correct type", () => {
    const div = document.createElement("div");
    Object.defineProperty(div, "getBoundingClientRect", {
      value: () => ({
        left: 0,
        top: 0,
        right: 100,
        bottom: 50,
        width: 100,
        height: 50,
        x: 0,
        y: 0,
        toJSON: () => {},
      }),
      configurable: true,
    });

    const event = createHumanMouseEvent(div, "click");
    expect(event).toBeInstanceOf(MouseEvent);
    expect(event.type).toBe("click");
    expect(event.bubbles).toBe(true);
    expect(event.cancelable).toBe(true);
    expect(event.button).toBe(0);
    expect(event.buttons).toBe(1);
    // clientX/Y should be randomized near the element center
    expect(event.clientX).toBeGreaterThanOrEqual(0);
    expect(event.clientX).toBeLessThanOrEqual(100);
  });

  it("accepts custom options", () => {
    const div = document.createElement("div");
    Object.defineProperty(div, "getBoundingClientRect", {
      value: () => ({
        left: 10,
        top: 20,
        right: 110,
        bottom: 70,
        width: 100,
        height: 50,
        x: 10,
        y: 20,
        toJSON: () => {},
      }),
      configurable: true,
    });

    const event = createHumanMouseEvent(div, "mousedown", {
      clientX: 42,
      clientY: 17,
      bubbles: false,
    });

    expect(event.type).toBe("mousedown");
    expect(event.clientX).toBe(42);
    expect(event.clientY).toBe(17);
    expect(event.bubbles).toBe(false);
  });
});

describe("exponentialDelay", () => {
  it("resolves with delay between minMs and maxMs", async () => {
    const start = Date.now();
    await exponentialDelay(5, 40);
    const elapsed = Date.now() - start;
    // With exponential distribution and clamping, elapsed should be >= 5ms
    // and typically < 150ms (allowing margin for test runner overhead).
    expect(elapsed).toBeGreaterThanOrEqual(0);
    expect(elapsed).toBeLessThan(200);
  });
});

describe("generateClickTrajectory", () => {
  it("has points between start and end", () => {
    const traj = generateClickTrajectory(0, 0, 100, 200, 50);
    expect(traj.points.length).toBeGreaterThanOrEqual(2);
    expect(traj.durationMs).toBe(50);

    // First point should be near start.
    const first = traj.points[0];
    expect(Math.abs(first.x)).toBeLessThanOrEqual(5); // near 0 with jitter
    expect(Math.abs(first.y)).toBeLessThanOrEqual(5);

    // Last point should be near end.
    const last = traj.points[traj.points.length - 1];
    expect(Math.abs(last.x - 100)).toBeLessThanOrEqual(5);
    expect(Math.abs(last.y - 200)).toBeLessThanOrEqual(5);

    // Timestamps should be within duration.
    expect(last.t).toBeLessThanOrEqual(50);
    expect(first.t).toBe(0);
  });

  it("duration matches input", () => {
    const traj = generateClickTrajectory(0, 0, 50, 50, 100);
    expect(traj.durationMs).toBe(100);
  });

  it("produces at least 2 points", () => {
    const traj = generateClickTrajectory(0, 0, 10, 10, 1);
    expect(traj.points.length).toBeGreaterThanOrEqual(2);
  });
});
