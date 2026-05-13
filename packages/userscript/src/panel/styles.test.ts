import { describe, it, expect, beforeEach } from "vitest";
import { injectStyles } from "./styles.js";

declare var __gmAddStyleCalls: string[];
declare function __gmClearAll(): void;

describe("injectStyles", () => {
  beforeEach(() => {
    __gmClearAll();
  });

  it("should call GM_addStyle exactly once", () => {
    injectStyles();
    expect(__gmAddStyleCalls).toHaveLength(1);
  });

  it("should inject CSS scoped under taobao-snipe-panel", () => {
    injectStyles();
    const css = __gmAddStyleCalls[0];
    expect(css).toContain("#taobao-snipe-panel");
  });

  it("should include countdown pulse keyframes", () => {
    injectStyles();
    const css = __gmAddStyleCalls[0];
    expect(css).toContain("countdownPulse");
  });

  it("should include zeroFlash keyframes", () => {
    injectStyles();
    const css = __gmAddStyleCalls[0];
    expect(css).toContain("zeroFlash");
  });

  it("should include panelSlideIn keyframes", () => {
    injectStyles();
    const css = __gmAddStyleCalls[0];
    expect(css).toContain("panelSlideIn");
  });

  it("should include checkFadeIn keyframes", () => {
    injectStyles();
    const css = __gmAddStyleCalls[0];
    expect(css).toContain("checkFadeIn");
  });

  it("should include reduced-motion media query", () => {
    injectStyles();
    const css = __gmAddStyleCalls[0];
    expect(css).toContain("prefers-reduced-motion");
  });

  it("should include status dot selectors", () => {
    injectStyles();
    const css = __gmAddStyleCalls[0];
    expect(css).toContain("data-status");
  });
});
