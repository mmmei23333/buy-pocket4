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

  // SKU input
  const skuLabel = document.createElement("label");
  skuLabel.textContent = "目标SKU";
  skuLabel.style.display = "block";
  skuLabel.style.fontSize = "12px";
  skuLabel.style.color = "rgba(255,255,255,0.6)";
  skuLabel.style.marginBottom = "4px";

  const skuInput = document.createElement("input");
  skuInput.setAttribute("data-config-sku", "true");
  skuInput.type = "text";
  skuInput.value = config.sku;
  skuInput.placeholder = "自动检测或手动输入";
  skuInput.style.cssText = "background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:6px;padding:8px 12px;color:#fff;font-size:14px;width:100%;height:36px;margin-bottom:12px";

  // Quantity input
  const qtyLabel = document.createElement("label");
  qtyLabel.textContent = "数量 (1-99)";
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
  timeLabel.textContent = "抢购时间";
  timeLabel.style.display = "block";
  timeLabel.style.fontSize = "12px";
  timeLabel.style.color = "rgba(255,255,255,0.6)";
  timeLabel.style.marginBottom = "4px";

  const timeRow = document.createElement("div");
  timeRow.style.cssText = "display:flex;gap:8px;margin-bottom:4px";

  const timeInput = document.createElement("input");
  timeInput.setAttribute("data-config-time", "true");
  timeInput.type = "datetime-local";
  timeInput.step = "1";
  const d = new Date(config.targetTime);
  timeInput.value = d.getFullYear() + "-" +
    String(d.getMonth()+1).padStart(2,"0") + "-" +
    String(d.getDate()).padStart(2,"0") + "T" +
    String(d.getHours()).padStart(2,"0") + ":" +
    String(d.getMinutes()).padStart(2,"0") + ":" +
    String(d.getSeconds()).padStart(2,"0");
  timeInput.style.cssText = "background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);border-radius:6px;padding:8px 12px;color:#fff;font-size:14px;flex:1;height:36px;color-scheme:dark";
  timeRow.appendChild(timeInput);

  // Quick-set buttons
  function addQuickBtn(text: string, offsetMs: number): void {
    const btn = document.createElement("button");
    btn.textContent = text;
    btn.style.cssText = "background:rgba(0,212,255,0.1);border:1px solid rgba(0,212,255,0.3);border-radius:6px;padding:8px 10px;color:#00d4ff;font-size:12px;cursor:pointer;white-space:nowrap;height:36px";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const newTime = new Date(Date.now() + offsetMs);
      timeInput.value = newTime.getFullYear() + "-" +
        String(newTime.getMonth()+1).padStart(2,"0") + "-" +
        String(newTime.getDate()).padStart(2,"0") + "T" +
        String(newTime.getHours()).padStart(2,"0") + ":" +
        String(newTime.getMinutes()).padStart(2,"0") + ":" +
        String(newTime.getSeconds()).padStart(2,"0");
      timeInput.dispatchEvent(new Event("input", { bubbles: true }));
    });
    timeRow.appendChild(btn);
  }
  addQuickBtn("+1分", 60000);
  addQuickBtn("+5分", 300000);
  addQuickBtn("+30分", 1800000);

  // Auto-save on input change (debounced 300ms)
  function scheduleSave(): void {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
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
  timeInput.addEventListener("change", scheduleSave);

  container.appendChild(skuLabel);
  container.appendChild(skuInput);
  container.appendChild(qtyLabel);
  container.appendChild(qtyInput);
  container.appendChild(timeLabel);
  container.appendChild(timeRow);

  return {
    getConfig(): SnipeConfig {
      return { ...internalConfig };
    },

    setConfig(c: SnipeConfig): void {
      internalConfig = { ...c };
      skuInput.value = c.sku;
      qtyInput.value = String(c.quantity);
      const nd = new Date(c.targetTime);
      timeInput.value = nd.getFullYear() + "-" +
        String(nd.getMonth()+1).padStart(2,"0") + "-" +
        String(nd.getDate()).padStart(2,"0") + "T" +
        String(nd.getHours()).padStart(2,"0") + ":" +
        String(nd.getMinutes()).padStart(2,"0") + ":" +
        String(nd.getSeconds()).padStart(2,"0");
    },

    validate(): ConfigFormErrors | null {
      const errors: ConfigFormErrors = {};
      const sku = skuInput.value.trim();
      const qty = parseInt(qtyInput.value, 10);
      const timeVal = new Date(timeInput.value).getTime();

      if (!sku) errors.sku = "SKU不能为空";
      if (isNaN(qty) || qty < 1 || qty > 99) errors.quantity = "数量需在1-99之间";
      if (isNaN(timeVal) || timeVal <= Date.now() + 5000) errors.targetTime = "时间必须晚于现在至少5秒";

      return Object.keys(errors).length > 0 ? errors : null;
    },

    destroy(): void {
      if (debounceTimer) clearTimeout(debounceTimer);
      container.innerHTML = "";
    },
  };
}
