/**
 * First-install onboarding guide shown when config is null per D-11.
 * Shows 4 steps + warning + dismiss button.
 */

import type { IStorage } from "@taobao-snipe/core";

export function createOnboarding(
  parent: HTMLElement,
  storage: IStorage<unknown>,
  onDismiss?: () => void,
): HTMLElement {
  const container = document.createElement("div");
  container.style.padding = "16px";

  const heading = document.createElement("div");
  heading.textContent = "欢迎使用抢购助手 v1.0";
  heading.style.fontSize = "16px";
  heading.style.fontWeight = "600";
  heading.style.marginBottom = "16px";
  container.appendChild(heading);

  const steps = [
    "(1)脚本会自动检测购物车中的商品，在下拉菜单中选择目标。",
    "(2)设置购买数量 (1-99)，默认为 1 件。",
    "(3)设定精确的抢购时间，精确到毫秒。",
    "(4)到时间后脚本全自动完成结算和下单，无需手动操作。",
  ];

  steps.forEach((text, i) => {
    const step = document.createElement("div");
    step.setAttribute("data-onboarding-step", String(i + 1));
    step.textContent = text;
    step.style.fontSize = "14px";
    step.style.opacity = "0.85";
    step.style.marginBottom = "8px";
    step.style.lineHeight = "1.5";
    container.appendChild(step);
  });

  const warning = document.createElement("div");
  warning.style.display = "flex";
  warning.style.alignItems = "center";
  warning.style.gap = "6px";
  warning.style.color = "#ffa502";
  warning.style.fontSize = "13px";
  warning.style.marginTop = "12px";
  warning.style.marginBottom = "16px";
  warning.textContent = "⚠ 请保持在购物车页面，不要切换标签页";
  container.appendChild(warning);

  const dismissBtn = document.createElement("button");
  dismissBtn.setAttribute("data-onboarding-dismiss", "true");
  dismissBtn.textContent = "知道了，开始配置";
  dismissBtn.style.width = "100%";
  dismissBtn.style.padding = "10px 0";
  dismissBtn.style.background = "rgba(0, 212, 255, 0.15)";
  dismissBtn.style.border = "1px solid #00d4ff";
  dismissBtn.style.borderRadius = "6px";
  dismissBtn.style.color = "#00d4ff";
  dismissBtn.style.fontSize = "14px";
  dismissBtn.style.cursor = "pointer";
  dismissBtn.style.textAlign = "center";

  dismissBtn.addEventListener("click", async () => {
    await storage.set("onboardingComplete", true);
    container.remove();
    if (onDismiss) onDismiss();
  });

  container.appendChild(dismissBtn);
  return container;
}
