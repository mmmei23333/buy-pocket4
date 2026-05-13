/**
 * FSM-to-DOM checkout orchestrator with anti-detection and rehydration.
 *
 * @threat T-02-07: checkRehydration validates checkpoint age (<2min).
 * @threat T-02-09: FSM transitions only allowed per transition table.
 * @threat T-02-08: Sound failures never block FSM execution.
 */
import { createFSM, randomizeClick, exponentialDelay } from "@taobao-snipe/core";
import type { CheckoutState, FSMInstance, IStorage, INetwork, INotification, SelectorsConfig } from "@taobao-snipe/core";
import type { SnipeConfig } from "./types.js";
import { PanelState } from "./types.js";
import type { PanelAPI } from "./panel/panel.js";
import { scanCartItems, findTargetItem, checkTargetCheckbox } from "./cart-scraper.js";
import { createResultBanner, createConfirmOverlay } from "./result-banner.js";

export interface OrchestratorDeps {
  storage: IStorage;
  notification: INotification;
  panel: PanelAPI;
  selectors: SelectorsConfig;
  sound: { playSuccessChime(): void; playFailureTone(): void; stopAll(): void };
}

export interface OrchestratorAPI {
  start(config: SnipeConfig): void;
  stop(): void;
  getState(): CheckoutState;
}

interface FSMCheckpoint {
  state: string;
  config: SnipeConfig;
  startedAt: number;
}

const CHECKPOINT_MAX_AGE_MS = 2 * 60 * 1000;

export function createOrchestrator(deps: OrchestratorDeps): OrchestratorAPI {
  const { storage, notification, panel, selectors, sound } = deps;
  let fsm = createFSM({ timeoutMs: 8000, maxRetries: 2 });
  let activeConfig: SnipeConfig | null = null;
  let confirmOverlay: HTMLElement | null = null;
  let resultBanner: HTMLElement | null = null;

  function showResult(state: CheckoutState, details?: { orderId?: string }): void {
    if (confirmOverlay) { confirmOverlay.remove(); confirmOverlay = null; }
    const banner = createResultBanner(state, details);
    resultBanner = banner;
    const panelEl = panel.getElement();
    const existingBanner = panelEl.querySelector("[data-result-banner]");
    if (existingBanner) existingBanner.remove();
    banner.setAttribute("data-result-banner", "true");
    let placeholder = panelEl.querySelector("[data-result-placeholder]") as HTMLElement;
    if (!placeholder) {
      placeholder = document.createElement("div");
      placeholder.setAttribute("data-result-placeholder", "true");
      panelEl.appendChild(placeholder);
    }
    placeholder.innerHTML = "";
    placeholder.appendChild(banner);
    const resetBtn = banner.querySelector("button");
    if (resetBtn) { resetBtn.addEventListener("click", () => { stop(); }); }
    try { if (state === "SUCCESS") sound.playSuccessChime(); else sound.playFailureTone(); } catch {}
    panel.showResult(state === "SUCCESS", state);
    try {
      if (state === "SUCCESS") notification.notify("抢购成功", details?.orderId ?? "下单成功", "success");
      else notification.notify("抢购失败", state, "error");
    } catch {}
  }

  async function handleSelectingCartItems(): Promise<void> {
    panel.setState(PanelState.SNIPING);
    panel.updateStatus("正在扫描购物车...");
    const result = scanCartItems(selectors, document);
    const items = result.items;
    if (items.length === 0) { fsm.transition("ERROR_TIMEOUT"); handleTerminalState(); return; }
    const targetItem = findTargetItem(items, activeConfig!.sku);
    if (!targetItem) { throw new Error("Target SKU not found: " + activeConfig!.sku); }
    checkTargetCheckbox(targetItem);
    await exponentialDelay(250, 500);
    fsm.transition("CART_CHECKBOXES_CHECKED");
    await handleClickingCheckout();
  }

  async function handleClickingCheckout(): Promise<void> {
    panel.updateStatus("正在点击结算...");
    const checkpoint: FSMCheckpoint = { state: "CLICKING_CHECKOUT", config: activeConfig!, startedAt: Date.now() };
    await storage.set("fsmCheckpoint", checkpoint);
    const checkoutEntry = selectors.pages.cart.checkoutButton;
    if (!checkoutEntry) { throw new Error("Checkout button selector not configured"); }
    let checkoutBtn: Element | null = null;
    for (const sel of checkoutEntry.fallbacks) { checkoutBtn = document.querySelector(sel); if (checkoutBtn) break; }
    if (!checkoutBtn) { throw new Error("Checkout button not found in DOM"); }
    const coords = randomizeClick(checkoutBtn, 5);
    checkoutBtn.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: coords.clientX, clientY: coords.clientY, button: 0 }));
  }

  function handleOnConfirmPage(): void {
    confirmOverlay = createConfirmOverlay();
    document.body.appendChild(confirmOverlay);
    panel.updateStatus("在确认页面...");
  }

  async function handleConfirmingOrder(): Promise<void> {
    const submitEntry = selectors.pages.orderConfirm.submitOrder;
    if (!submitEntry) { fsm.transition("ERROR_TIMEOUT"); handleTerminalState(); return; }
    let submitBtn: Element | null = null;
    for (const sel of submitEntry.fallbacks) { submitBtn = document.querySelector(sel); if (submitBtn) break; }
    if (!submitBtn) { fsm.transition("ERROR_TIMEOUT"); handleTerminalState(); return; }
    const coords = randomizeClick(submitBtn, 5);
    submitBtn.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: coords.clientX, clientY: coords.clientY, button: 0 }));
    await exponentialDelay(500, 1000);
    fsm.transition("ORDER_SUBMITTED");
  }

  function handleTerminalState(): void {
    const state = fsm.getState();
    if (state === "SUCCESS") showResult("SUCCESS", { orderId: undefined });
    else if (state.startsWith("FAILED_")) showResult(state as CheckoutState);
  }

  function dispatchState(): void {
    const state = fsm.getState();
    switch (state) {
      case "SELECTING_CART_ITEMS": handleSelectingCartItems().catch((err) => { console.error("[Snipe] error:", err); }); break;
      case "CLICKING_CHECKOUT": handleClickingCheckout().catch((err) => { console.error("[Snipe] error:", err); }); break;
      case "ON_CONFIRM_PAGE": handleOnConfirmPage(); break;
      case "CONFIRMING_ORDER": handleConfirmingOrder().catch((err) => { console.error("[Snipe] error:", err); }); break;
      case "SUCCESS": case "FAILED_CAPTCHA": case "FAILED_RISK_CONTROL": case "FAILED_SESSION_EXPIRED": case "FAILED_TIMEOUT": handleTerminalState(); break;
    }
  }

  return {
    start(config: SnipeConfig): void {
      activeConfig = config;
      fsm = createFSM({ timeoutMs: 8000, maxRetries: 2 });
      fsm.transition("TIME_REACHED");
      fsm.transition("TIME_REACHED");
      dispatchState();
    },
    stop(): void {
      fsm.reset();
      sound.stopAll();
      activeConfig = null;
      if (confirmOverlay) { confirmOverlay.remove(); confirmOverlay = null; }
      if (resultBanner) { resultBanner.remove(); resultBanner = null; }
      storage.remove("fsmCheckpoint").catch(() => {});
      panel.setState(PanelState.CONFIGURING);
      panel.updateStatus("已停止");
    },
    getState(): CheckoutState { return fsm.getState(); },
  };
}

export async function checkRehydration(storage: IStorage<unknown>): Promise<{ state: string; config: SnipeConfig } | null> {
  const raw = await storage.get("fsmCheckpoint");
  if (!raw) return null;
  const checkpoint = raw as FSMCheckpoint;
  if (!checkpoint.state || !checkpoint.config || !checkpoint.startedAt) {
    await storage.remove("fsmCheckpoint");
    return null;
  }
  const age = Date.now() - checkpoint.startedAt;
  if (age > CHECKPOINT_MAX_AGE_MS || age < 0) {
    await storage.remove("fsmCheckpoint");
    return null;
  }
  return { state: checkpoint.state, config: checkpoint.config };
}
