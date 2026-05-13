import type { CheckoutState } from "@taobao-snipe/core";
import type { SnipeError } from "@taobao-snipe/core";

export function createResultBanner(
  state: CheckoutState,
  details?: { orderId?: string },
): HTMLElement {
  return document.createElement("div");
}

export function createConfirmOverlay(): HTMLElement {
  return document.createElement("div");
}

export function createErrorBanner(error: SnipeError): HTMLElement {
  return document.createElement("div");
}
