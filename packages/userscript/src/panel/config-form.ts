/**
 * Config form with 3 inputs (SKU, quantity, datetime) + validation + auto-save.
 * Per D-18, D-19, D-20, D-22 and UI-SPEC form element contracts.
 */

import type { IStorage } from "@taobao-snipe/core";
import type { SnipeConfig } from "../types.js";

export interface ConfigFormErrors {
  sku?: string;
  quantity?: string;
  targetTime?: string;
}

export interface ConfigFormAPI {
  getConfig(): SnipeConfig;
  setConfig(config: SnipeConfig): void;
  validate(): ConfigFormErrors | null;
  destroy(): void;
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export function createConfigForm(
  container: HTMLElement,
  config: SnipeConfig,
  storage: IStorage<unknown>,
  onConfigChange: (config: SnipeConfig) => void,
): ConfigFormAPI {
  let internalConfig = { ...config };

  function formatDatetime(ms: number): string {
    const d = new Date(ms);
    const pad = (n: number, len = 2) => String(n).padStart(len, "0");
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
  }

  // SKU input
  const skuLabel = document.createElement("label");
  skuLabel.textContent = "Target SKU";
  skuLabel.style.display = "block";
  skuLabel.style.fontSize = "12px";
  skuLabel.style.color = "rgba(255,255,255,0.6)";
  skuLabel.style.marginBottom = "4px";

  const skuInput = document.createElement("input");
  skuInput.setAttribute("data-config-sku", "true");
  skuInput.type = "text";
  skuInput.value = config.sku;
  skuInput.placeholder = "Auto-detect or manual input";
  skuInput.style.cssText = "background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:6px;padding:8px 12px;color:#fff;font-size:14px;width:100%;height:36px;margin-bottom:12px";

  // Quantity input
  const qtyLabel = document.createElement("label");
  qtyLabel.textContent = "Quantity (1-99)";
  qtyLabel.style.display = "block";
  qtyLabel.style.fontSize = "12px";
  qtyLabel.style.color = "rgba(255,255,255,0.6)";
  qtyLabel.style.marginBottom = "4px";

  const qtyInput = document.createElement("input");
  qtyInput.setAttribute("data-config-quantity", "true");
  qtyInput.type = "number";
  qtyInput.min = "1";
  qtyInput.max = "99";
  qtyInput.step = "1";
  qtyInput.value = String(config.quantity);
  qtyInput.style.cssText = "background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:6px;padding:8px 12px;color:#fff;font-size:14px;width:80px;height:36px;margin-bottom:12px;-webkit-appearance:textfield;-moz-appearance:textfield;appearance:textfield";

  // Datetime input
  const timeLabel = document.createElement("label");
  timeLabel.textContent = "Snipe Time";
  timeLabel.style.display = "block";
  timeLabel.style.fontSize = "12px";
  timeLabel.style.color = "rgba(255,255,255,0.6)";
  timeLabel.style.marginBottom = "4px";

  const timeInput = document.createElement("input");
  timeInput.setAttribute("data-config-time", "true");
  timeInput.type = "text";
  timeInput.value = formatDatetime(config.targetTime);
  timeInput.placeholder = "YYYY-MM-DD HH:MM:SS.sss";
  timeInput.style.cssText = "background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:6px;padding:8px 12px;color:#fff;font-size:14px;width:100%;height:36px;margin-bottom:12px;font-family:Consolas,monospace";

  // Auto-save on input change (debounced 300ms)
  function scheduleSave(): void {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      // Update internal config from inputs
      internalConfig.sku = skuInput.value.trim();
      internalConfig.quantity = parseInt(qtyInput.value, 10) || 1;
      const parsed = new Date(timeInput.value).getTime();
      if (!isNaN(parsed)) internalConfig.targetTime = parsed;

      storage.set("snipeConfig", internalConfig);
      onConfigChange({ ...internalConfig });
    }, 300);
  }

  skuInput.addEventListener("input", scheduleSave);
  qtyInput.addEventListener("input", scheduleSave);
  timeInput.addEventListener("input", scheduleSave);

  // Re-format datetime on blur
  timeInput.addEventListener("blur", () => {
    const parsed = new Date(timeInput.value).getTime();
    if (!isNaN(parsed) && parsed > Date.now()) {
      timeInput.value = formatDatetime(parsed);
    }
  });

  container.appendChild(skuLabel);
  container.appendChild(skuInput);
  container.appendChild(qtyLabel);
  container.appendChild(qtyInput);
  container.appendChild(timeLabel);
  container.appendChild(timeInput);

  return {
    getConfig(): SnipeConfig {
      return { ...internalConfig };
    },

    setConfig(c: SnipeConfig): void {
      internalConfig = { ...c };
      skuInput.value = c.sku;
      qtyInput.value = String(c.quantity);
      timeInput.value = formatDatetime(c.targetTime);
    },

    validate(): ConfigFormErrors | null {
      const errors: ConfigFormErrors = {};
      const sku = skuInput.value.trim();
      const qty = parseInt(qtyInput.value, 10);
      const timeVal = new Date(timeInput.value).getTime();

      if (!sku) errors.sku = "SKU cannot be empty";
      if (isNaN(qty) || qty < 1 || qty > 99) errors.quantity = "Quantity must be 1-99";
      if (isNaN(timeVal) || timeVal <= Date.now() + 5000) errors.targetTime = "Time must be at least 5 seconds in the future";

      return Object.keys(errors).length > 0 ? errors : null;
    },

    destroy(): void {
      if (debounceTimer) clearTimeout(debounceTimer);
      container.innerHTML = "";
    },
  };
}
