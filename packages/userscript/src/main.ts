/**
 * Tampermonkey userscript entry point.
 * @run-at document-start
 */

import { GMStorageAdapter } from "./adapters/gm-storage.js";
import { GMNetworkAdapter } from "./adapters/gm-network.js";
import { GMNotificationAdapter } from "./adapters/gm-notification.js";
import { bootstrap } from "@taobao-snipe/runtime";

async function main(): Promise<void> {
  console.log("[Snipe] main() starting, readyState=" + document.readyState);
  try {
    // Wait for body if not available yet (safety net for document-start timing)
    if (!document.body) {
      console.log("[Snipe] body not ready, waiting for DOMContentLoaded...");
      await new Promise<void>((resolve) => {
        document.addEventListener("DOMContentLoaded", () => resolve(), { once: true });
      });
    }
    console.log("[Snipe] body ready, bootstrapping...");
    await bootstrap({
      storage: new GMStorageAdapter<unknown>(),
      network: new GMNetworkAdapter(),
      notification: new GMNotificationAdapter(),
    });
    console.log("[Snipe] bootstrap complete");
  } catch (err) {
    console.error("[Snipe] fatal init error:", err);
  }
}

main();
