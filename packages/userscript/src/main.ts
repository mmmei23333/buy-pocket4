/**
 * Tampermonkey userscript entry point.
 * @run-at document-start
 *
 * Sequence:
 * 1. maskWebdriver() (anti-detection)
 * 2. injectStyles() (panel CSS)
 * 3. Load persisted state from storage
 * 4. Init panel + wire components
 * 5. Show onboarding if first install
 * 6. Wire config form + auto-save
 * 7. Wire time sync + countdown
 */

import { maskWebdriver } from "@taobao-snipe/core";
import { GMStorageAdapter } from "./adapters/gm-storage.js";
import { GMNetworkAdapter } from "./adapters/gm-network.js";
import { GMNotificationAdapter } from "./adapters/gm-notification.js";
import { injectStyles } from "./panel/styles.js";
import { initPanel } from "./panel/panel.js";
import { createOnboarding } from "./panel/onboarding.js";
import { createConfigForm } from "./panel/config-form.js";
import { createCountdown } from "./panel/countdown.js";
import { TimeSyncClient } from "./time-sync-client.js";
import type { SnipeConfig, PanelPosition } from "./types.js";
import { PanelState } from "./types.js";
import type { SnipeConfig as ConfigType, PanelPosition as PosType } from "./types.js";
import type { TimeSyncState } from "@taobao-snipe/core";
import { createOrchestrator, checkRehydration, type OrchestratorAPI } from './orchestrator.js';
import { createPreflight } from './preflight.js';
import { SELECTORS_V1 } from '@taobao-snipe/core';
import { initAudioContext, playSuccessChime, playFailureTone, stopAll } from './sound.js';

async function main(): Promise<void> {
  // 1. Anti-detection
  maskWebdriver();

  // 2. Inject CSS
  injectStyles();

  // 3. Create adapters
  const storage = new GMStorageAdapter<unknown>();
  const rehydration = await checkRehydration(storage);
  const network = new GMNetworkAdapter();
  const notifier = new GMNotificationAdapter();
  let orchestrator: OrchestratorAPI | null = null;

  // 4. Load persisted state
  const savedConfig = await storage.get<SnipeConfig>("snipeConfig");
  const savedPos = await storage.get<PosType>("panelPosition");
  const panelMinimized = await storage.get<boolean>("panelMinimized");
  const onboardingComplete = await storage.get<boolean>("onboardingComplete");

  // 5. Determine initial state
  let initialConfig: SnipeConfig | null = null;
  if (savedConfig) {
    initialConfig = savedConfig;
  }

  // 6. Init panel
  const panel = await initPanel(initialConfig, storage);

  // 7. Append to page
  document.body.appendChild(panel.getElement());

  // 8. Apply saved position
  if (savedPos) {
    const el = panel.getElement();
    el.style.bottom = "auto";
    el.style.right = "auto";
    el.style.left = savedPos.x + "px";
    el.style.top = savedPos.y + "px";
  }

  // Apply minimized state
  if (panelMinimized) {
    const el = panel.getElement();
    el.style.maxHeight = "48px";
    el.style.width = "48px";
    el.style.borderRadius = "50%";
  }

  // 9. Page navigation rehydration: resume FSM from checkpoint
  if (rehydration) {
    orchestrator = createOrch(rehydration.config);
    orchestrator.start(rehydration.config);
    panel.setState(PanelState.SNIPING);
    panel.updateStatus("已恢复抢购流程...");
  } else if (!onboardingComplete) {
    // 10. Show onboarding if first install
    const onboardingEl = createOnboarding(
      panel.getElement(),
      storage,
      () => {
        // Dismiss callback: show config form
        panel.setState(PanelState.CONFIGURING);
        setupConfigForm();
      },
    );
    const configPlaceholder = panel.getElement().querySelector(
      "[data-config-placeholder]",
    ) as HTMLElement;
    if (configPlaceholder) {
      configPlaceholder.innerHTML = "";
      configPlaceholder.appendChild(onboardingEl);
      panel.setState(PanelState.FIRST_INSTALL);
      storage.set("onboardingComplete", false); // Will be set to true on dismiss
    }
  } else if (initialConfig) {
    // Has config — set up normally
    panel.setState(PanelState.IDLE);
    setupConfigForm();
    if (initialConfig.targetTime > Date.now()) {
      setupCountdownAndSync(initialConfig);
    }
  } else {
    // No config, no onboarding — idle
    panel.setState(PanelState.IDLE);
    setupConfigForm();
  }

  function createOrch(config: SnipeConfig): OrchestratorAPI {
    return createOrchestrator({
      storage,
      notification: notifier,
      panel,
      selectors: SELECTORS_V1,
      sound: { playSuccessChime, playFailureTone, stopAll },
    });
  }

  function setupConfigForm(): void {
    const configPlaceholder = panel.getElement().querySelector(
      "[data-config-placeholder]",
    ) as HTMLElement;
    if (!configPlaceholder) return;

    const currentConfig = initialConfig ?? {
      sku: "",
      skuSource: "manual" as const,
      quantity: 1,
      targetTime: Date.now() + 3600000,
    };

    const configForm = createConfigForm(
      configPlaceholder,
      currentConfig,
      storage,
      (newConfig: SnipeConfig) => {
        initialConfig = newConfig;
        const errors = configForm.validate();
        if (errors === null) {
          setupCountdownAndSync(newConfig);
        }
      },
    );
  }

  function setupCountdownAndSync(config: SnipeConfig): void {
    // Create countdown
    const countdownDisplay = panel.getElement().querySelector(
      "[data-countdown-digits]",
    ) as HTMLElement;
    if (!countdownDisplay) return;

    const countdown = createCountdown(countdownDisplay);

    // Update target time display
    const targetTimeEl = panel.getElement().querySelector(
      "[data-target-time]",
    ) as HTMLElement;
    if (targetTimeEl) {
      const d = new Date(config.targetTime);
      targetTimeEl.textContent = "目标: " + d.toISOString().replace("T", " ").slice(0, 23);
    }

    orchestrator = createOrch(config);

    // Create time sync client
    const timeSync = new TimeSyncClient(
      network,
      "http://localhost:3333",
      (offset, label) => {
        // Update sync label in panel
        const syncLabelEl = panel.getElement().querySelector(
          "[data-sync-label]",
        ) as HTMLElement;
        if (syncLabelEl) {
          const labels: Record<string, string> = {
            healthy: "已同步",
            degraded: "同步延迟",
            failed: "同步失败，使用本地时钟",
          };
          syncLabelEl.textContent = labels[label] ?? label;
        }

        // Update countdown offset
        countdown.updateOffset(offset);
        panel.updateStatus(label);

        // Transition to ARMED if sync is healthy/degraded
        if (label === "healthy" || label === "degraded") {
          const validationErrors = validateConfig(config);
          if (!validationErrors) {
            panel.setState(PanelState.ARMED);

          // T-5min pre-flight trigger (D-30)
          const remaining = config.targetTime - Date.now();
          if (remaining <= 300000 && !preflightStarted) {
            preflightStarted = true;
            panel.setState(PanelState.PRE_FLIGHT);
            preflight.refresh().then(() => {
              panel.updatePreflight({
                checks: preflight.getResults().map(r => ({
                  name: r.name,
                  status: r.status === "warn" ? "fail" : r.status,
                  detail: r.detail,
                  checkedAt: r.checkedAt,
                })),
                overallStatus: preflight.getOverallStatus(),
              });
              preflight.startAutoRefresh(30000);
            });
          }
          }
        }
      },
    );

    // Pre-flight setup
    let preflightStarted = false;
    const preflightContainer = panel.getPreflightContainer();
    const preflight = createPreflight(
      preflightContainer,
      storage,
      SELECTORS_V1,
      network,
      timeSync,
    );

    // Start time sync polling
    timeSync.startPolling(config.targetTime);

    // Start countdown
    const syncState = timeSync.getLastSyncState();
    const offset = syncState?.localOffset ?? 0;
    countdown.start(config.targetTime, offset, () => {
      panel.updateCountdown("正在抢购...", "critical");
      panel.setState(PanelState.SNIPING);
      preflight.destroy();
      orchestrator?.start(config);
    });

    // Sync immediately
    timeSync.sync();
  }

  function validateConfig(c: SnipeConfig): string | null {
    if (!c.sku) return "SKU必填";
    if (c.quantity < 1 || c.quantity > 99) return "数量无效";
    if (c.targetTime <= Date.now()) return "时间已过期";
    return null;
  }

  // Wire stop button to orchestrator
  const stopBtn = panel.getElement().querySelector('[data-stop-btn]') as HTMLElement;
  if (stopBtn) {
    stopBtn.addEventListener('click', () => {
      if (orchestrator) {
        orchestrator.stop();
        orchestrator = null;
      } else {
        panel.setState(PanelState.IDLE);
        panel.updateStatus("已取消");
      }
    });
  }
}

// Boot when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", main);
} else {
  main();
}
