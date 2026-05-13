/**
 * Countdown display with rAF loop and color stages per D-25.
 */

import { getEffectiveTime } from "@taobao-snipe/core";

export type CountdownStage = "normal" | "warning" | "critical" | "zero";

export function formatCountdown(remainingMs: number): string {
  if (remainingMs < 0) remainingMs = 0;
  const hours = Math.floor(remainingMs / 3600000);
  const mins = Math.floor((remainingMs % 3600000) / 60000);
  const secs = Math.floor((remainingMs % 60000) / 1000);
  const ms = Math.floor(remainingMs % 1000);

  return [
    String(hours).padStart(2, "0"),
    String(mins).padStart(2, "0"),
    String(secs).padStart(2, "0"),
  ].join(":") + "." + String(ms).padStart(3, "0");
}

export function getStage(remainingMs: number): CountdownStage {
  if (remainingMs <= 0) return "zero";
  if (remainingMs < 10000) return "critical";
  if (remainingMs <= 60000) return "warning";
  return "normal";
}

export interface CountdownController {
  start(targetTime: number, localOffset: number, onZero?: () => void): void;
  stop(): void;
  updateOffset(newOffset: number): void;
}

export function createCountdown(displayElement: HTMLElement): CountdownController {
  let rafId: number | null = null;
  let targetTime = 0;
  let localOffset = 0;
  let onZeroCallback: (() => void) | undefined;
  let zeroFired = false;

  function cancelLoop(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function tick(): void {
    const remaining = targetTime - getEffectiveTime(localOffset);
    displayElement.textContent = formatCountdown(remaining);
    const stage = getStage(remaining);
    displayElement.setAttribute("data-stage", stage);

    if (remaining <= 0 && !zeroFired) {
      zeroFired = true;
      if (onZeroCallback) onZeroCallback();
    }

    if (rafId !== null) {
      rafId = requestAnimationFrame(tick);
    }
  }

  return {
    start(t: number, offset: number, onZero?: () => void): void {
      cancelLoop();
      targetTime = t;
      localOffset = offset;
      onZeroCallback = onZero;
      zeroFired = false;
      rafId = requestAnimationFrame(tick);
    },

    stop(): void {
      cancelLoop();
    },

    updateOffset(newOffset: number): void {
      localOffset = newOffset;
    },
  };
}
