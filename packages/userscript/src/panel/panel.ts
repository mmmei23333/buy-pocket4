/**
 * Floating control panel DOM shell injected into cart.taobao.com.
 */

import type { IStorage } from "@taobao-snipe/core";
import type { SnipeConfig, PanelPosition, PreflightResult } from "../types.js";
import { PanelState } from "../types.js";
import { createPanelStateMachine } from "./panel-state.js";

const SVG_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="#00d4ff" stroke-width="1.5"/><circle cx="8" cy="8" r="3" fill="#00d4ff" opacity="0.6"/></svg>';
const MINIMIZE_ICON = '<svg width="14" height="14" viewBox="0 0 14 14"><line x1="3" y1="7" x2="11" y2="7" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>';
const EXPAND_ICON = '<svg width="14" height="14" viewBox="0 0 14 14"><line x1="3" y1="7" x2="11" y2="7" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><line x1="7" y1="3" x2="7" y2="11" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>';

export interface PanelAPI {
  getElement(): HTMLElement;
  setState(state: PanelState): void;
  getState(): PanelState;
  updateCountdown(text: string, stage?: string): void;
  updateStatus(label: string): void;
  getPreflightContainer(): HTMLElement;
  updatePreflight(result: PreflightResult): void;
  showResult(success: boolean, detail: string): void;
  destroy(): void;
}

export function createPanelDOM(): HTMLElement {
  const panel = document.createElement("div");
  panel.id = "taobao-snipe-panel";
  Object.assign(panel.style, {
    position: "fixed", bottom: "20px", right: "20px", width: "380px",
    background: "rgba(26, 26, 46, 0.92)", backdropFilter: "blur(12px)",
    borderRadius: "12px", border: "1px solid rgba(0, 212, 255, 0.3)",
    boxShadow: "0 8px 32px rgba(0,0,0,0.4), 0 0 20px rgba(0,212,255,0.15)",
    zIndex: "2147483647", overflowX: "hidden", overflowY: "auto",
    transition: "max-height 250ms ease-in-out", maxHeight: "420px",
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    color: "#ffffff",
  });

  const header = document.createElement("div");
  header.setAttribute("data-panel-header", "true");
  Object.assign(header.style, {
    display: "flex", alignItems: "center", padding: "12px 16px",
    cursor: "grab", userSelect: "none",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  });

  const iconSpan = document.createElement("span");
  iconSpan.innerHTML = SVG_ICON;
  iconSpan.style.cssText = "display:inline-flex;margin-right:8px";

  const titleEl = document.createElement("span");
  titleEl.textContent = "抢购助手";
  titleEl.style.cssText = "font-size:16px;font-weight:600;flex:1";

  const minimizeBtn = document.createElement("button");
  minimizeBtn.setAttribute("data-minimize-btn", "true");
  minimizeBtn.innerHTML = MINIMIZE_ICON;
  minimizeBtn.style.cssText = "background:none;border:none;cursor:pointer;padding:2px;display:inline-flex;color:rgba(255,255,255,0.6)";

  header.appendChild(iconSpan);
  header.appendChild(titleEl);
  header.appendChild(minimizeBtn);

  const statusRow = document.createElement("div");
  statusRow.style.cssText = "display:flex;align-items:center;padding:6px 16px;gap:8px";

  const statusDot = document.createElement("span");
  statusDot.setAttribute("data-status", PanelState.FIRST_INSTALL);
  statusDot.style.cssText = "width:8px;height:8px;border-radius:50%;background-color:#666;flex-shrink:0";

  const statusLabel = document.createElement("span");
  statusLabel.setAttribute("data-status-label", "true");
  statusLabel.style.cssText = "font-size:12px;color:rgba(255,255,255,0.6)";

  statusRow.appendChild(statusDot);
  statusRow.appendChild(statusLabel);

  const countdownSection = document.createElement("div");
  countdownSection.setAttribute("data-countdown-section", "true");
  countdownSection.style.padding = "8px 16px";

  const countdownDigits = document.createElement("div");
  countdownDigits.setAttribute("data-countdown-digits", "true");
  countdownDigits.textContent = "--:--:--.---";
  countdownDigits.style.cssText = "font-size:30px;font-family:Consolas,monospace;font-weight:600;color:#fff;text-align:center;line-height:1.2";
  countdownDigits.setAttribute("data-stage", "normal");

  const targetTimeLabel = document.createElement("div");
  targetTimeLabel.setAttribute("data-target-time", "true");
  targetTimeLabel.style.cssText = "font-size:12px;color:rgba(255,255,255,0.4);text-align:center;margin-top:2px";

  const syncLabel = document.createElement("div");
  syncLabel.setAttribute("data-sync-label", "true");
  syncLabel.style.cssText = "font-size:11px;color:rgba(255,255,255,0.35);text-align:center";

  countdownSection.appendChild(countdownDigits);
  countdownSection.appendChild(targetTimeLabel);
  countdownSection.appendChild(syncLabel);

  const preflightSection = document.createElement("div");
  preflightSection.setAttribute("data-preflight-section", "true");
  preflightSection.style.cssText = "display:none;padding:8px 16px;border-top:1px solid rgba(255,255,255,0.06)";

  const preflightTitle = document.createElement("div");
  preflightTitle.style.cssText = "font-size:12px;font-weight:600;color:rgba(255,255,255,0.5);margin-bottom:6px";
  preflightSection.appendChild(preflightTitle);

  const configPlaceholder = document.createElement("div");
  configPlaceholder.setAttribute("data-config-placeholder", "true");
  configPlaceholder.style.cssText = "padding:8px 16px;border-top:1px solid rgba(255,255,255,0.06)";

  const stopBtn = document.createElement("button");
  stopBtn.setAttribute("data-stop-btn", "true");
  stopBtn.textContent = "停止抢购";
  stopBtn.style.cssText = "display:none;width:calc(100% - 32px);margin:8px 16px;padding:8px 0;background:#ff4757;color:#fff;border:none;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer";

  panel.appendChild(header);
  panel.appendChild(statusRow);
  panel.appendChild(countdownSection);
  panel.appendChild(preflightSection);
  panel.appendChild(configPlaceholder);
  panel.appendChild(stopBtn);

  return panel;
}

export async function initPanel(
  config: SnipeConfig | null,
  storage: IStorage<unknown>,
): Promise<PanelAPI> {
  const panel = createPanelDOM();
  const sm = createPanelStateMachine(
    config ? PanelState.IDLE : PanelState.FIRST_INSTALL,
  );

  const savedPos = await storage.get<PanelPosition>("panelPosition");
  let pos: PanelPosition;
  if (savedPos) {
    pos = savedPos;
    panel.style.bottom = "auto";
    panel.style.right = "auto";
    panel.style.left = pos.x + "px";
    panel.style.top = pos.y + "px";
  } else {
    pos = { x: -1, y: -1 };
  }

  const minimized = await storage.get<boolean>("panelMinimized");
  let isMinimized = minimized === true;
  if (isMinimized) {
    panel.style.maxHeight = "48px";
    panel.style.width = "48px";
    panel.style.borderRadius = "50%";
    const digits = panel.querySelector("[data-countdown-digits]") as HTMLElement;
    if (digits) digits.style.fontSize = "14px";
  }

  // Minimize toggle
  const minimizeBtn = panel.querySelector("[data-minimize-btn]") as HTMLElement;
  const headerIcon = panel.querySelector("[data-panel-header] span:first-child") as HTMLElement;
  const headerTitle = panel.querySelector("[data-panel-header] span:last-of-type") as HTMLElement;
  const minimizeHeader = panel.querySelector("[data-panel-header]") as HTMLElement;
  if (minimizeBtn && minimizeHeader) {
    minimizeBtn.addEventListener("click", () => {
      isMinimized = !isMinimized;
      if (isMinimized) {
        panel.style.maxHeight = "48px";
        panel.style.width = "48px";
        panel.style.overflowY = "hidden";
        panel.style.borderRadius = "50%";
        minimizeHeader.style.padding = "0";
        minimizeHeader.style.justifyContent = "center";
        minimizeHeader.style.borderBottom = "none";
        if (headerIcon) headerIcon.style.display = "none";
        if (headerTitle) headerTitle.style.display = "none";
        minimizeBtn.innerHTML = EXPAND_ICON;
      } else {
        panel.style.maxHeight = "420px";
        panel.style.overflowY = "auto";
        panel.style.width = "380px";
        panel.style.borderRadius = "12px";
        minimizeHeader.style.padding = "";
        minimizeHeader.style.justifyContent = "";
        minimizeHeader.style.borderBottom = "";
        if (headerIcon) headerIcon.style.display = "";
        if (headerTitle) headerTitle.style.display = "";
        minimizeBtn.innerHTML = MINIMIZE_ICON;
      }
      storage.set("panelMinimized", isMinimized);
    });
  }

  // Drag handler
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let panelStartLeft = 0;
  let panelStartTop = 0;

  const headerEl = panel.querySelector("[data-panel-header]") as HTMLElement;
  if (headerEl) {
    headerEl.addEventListener("mousedown", (e: Event) => {
      const me = e as MouseEvent;
      if ((me.target as HTMLElement).closest("[data-minimize-btn]")) return;
      dragging = true;
      dragStartX = me.clientX;
      dragStartY = me.clientY;
      const r = panel.getBoundingClientRect();
      panelStartLeft = r.left;
      panelStartTop = r.top;
      panel.style.transition = "none";
      panel.style.bottom = "auto";
      panel.style.right = "auto";
      panel.style.left = panelStartLeft + "px";
      panel.style.top = panelStartTop + "px";
    });
  }

  document.addEventListener("mousemove", (e: MouseEvent) => {
    if (!dragging) return;
    let nl = panelStartLeft + e.clientX - dragStartX;
    let nt = panelStartTop + e.clientY - dragStartY;
    const margin = 10;
    const r = panel.getBoundingClientRect();
    nl = Math.max(margin, Math.min(nl, window.innerWidth - r.width - margin));
    nt = Math.max(margin, Math.min(nt, window.innerHeight - r.height - margin));
    panel.style.left = nl + "px";
    panel.style.top = nt + "px";
  });

  document.addEventListener("mouseup", () => {
    if (!dragging) return;
    dragging = false;
    panel.style.transition = "200ms ease-out";
    const r = panel.getBoundingClientRect();
    const newPos: PanelPosition = { x: r.left, y: r.top };
    pos = newPos;
    storage.set("panelPosition", newPos);
  });

  // Element references
  const sdot = panel.querySelector("[data-status]") as HTMLElement;
  const slab = panel.querySelector("[data-status-label]") as HTMLElement;
  const cd = panel.querySelector("[data-countdown-digits]") as HTMLElement;
  const sbtn = panel.querySelector("[data-stop-btn]") as HTMLElement;
  const pfs = panel.querySelector("[data-preflight-section]") as HTMLElement;

  const STATUS_COLORS: Record<string, string> = {
    [PanelState.FIRST_INSTALL]: "#666",
    [PanelState.IDLE]: "#666",
    [PanelState.CONFIGURING]: "#ffa502",
    [PanelState.ARMED]: "#2ed573",
    [PanelState.PRE_FLIGHT]: "#ffa502",
    [PanelState.SNIPING]: "#00d4ff",
    [PanelState.SUCCESS]: "#2ed573",
    [PanelState.FAILED]: "#ff4757",
    [PanelState.STOPPED]: "#666",
  };

  return {
    getElement: () => panel,
    setState(s: PanelState) {
      if (sdot) {
        sdot.setAttribute("data-status", s);
        sdot.style.backgroundColor = STATUS_COLORS[s] ?? "#666";
      }
      if (sbtn) {
        const showStop = [PanelState.ARMED, PanelState.PRE_FLIGHT, PanelState.SNIPING].includes(s);
        sbtn.style.display = showStop ? "block" : "none";
      }
    },
    getState: () => sm.getState(),
    updateCountdown(text: string, stage?: string) {
      if (cd) {
        cd.textContent = text;
        if (stage) cd.setAttribute("data-stage", stage);
      }
    },
    updateStatus(label: string) {
      if (slab) slab.textContent = label;
    },
    getPreflightContainer() { return pfs; },
    updatePreflight(r: PreflightResult) {
      if (pfs) {
        pfs.style.display = "block";
        const title = pfs.querySelector("div") as HTMLElement;
        if (title) {
          title.textContent = r.overallStatus === "pass" ? "Pre-Snipe Checks" : "Pre-Snipe Checks - Warning";
        }
      }
    },
    showResult(ok: boolean, detail: string) {
      if (cd) {
        cd.textContent = ok ? "Success!" : detail;
        cd.style.fontSize = "14px";
        cd.style.color = ok ? "#2ed573" : "#ff4757";
      }
      if (sbtn) sbtn.style.display = "none";
    },
    destroy() { panel.remove(); },
  };
}
