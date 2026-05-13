/**
 * Progressive polling time sync client.
 * Fetches server time, computes local offset, adapts polling per TIME-03.
 */

import type { INetwork } from "@taobao-snipe/core";
import { getLocalTime, computeLocalOffset } from "@taobao-snipe/core";
import type { TimeSyncState } from "@taobao-snipe/core";
import type { SyncPrecisionLabel } from "./types.js";

export class TimeSyncClient {
  private lastSyncState: TimeSyncState | null = null;
  private pollTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private network: INetwork,
    private timeServerUrl: string,
    private onStateChange: (offset: number, label: SyncPrecisionLabel) => void,
  ) {}

  async sync(): Promise<void> {
    const t1 = getLocalTime();

    try {
      const response = await this.network.fetch(
        `${this.timeServerUrl.replace(/\/$/, "")}/api/time`,
      );
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = (await response.json()) as { unix: number; iso?: string };
      const t2 = getLocalTime();

      const localOffset = computeLocalOffset(data.unix, t1);
      const precisionMs = Math.abs(t2 - t1);

      let syncLabel: SyncPrecisionLabel;
      if (precisionMs <= 100) syncLabel = "healthy";
      else if (precisionMs <= 500) syncLabel = "degraded";
      else syncLabel = "failed";

      this.lastSyncState = {
        serverTime: data.unix,
        localOffset,
        precisionMs,
        lastSyncAt: t1,
      };

      this.onStateChange(localOffset, syncLabel);
    } catch {
      // Degraded mode: use last known offset if available
      if (this.lastSyncState) {
        this.onStateChange(this.lastSyncState.localOffset, "degraded");
      } else {
        this.onStateChange(0, "failed");
      }
    }
  }

  getPollingInterval(remainingMs: number): number {
    if (remainingMs > 300000) return 30000;
    if (remainingMs > 60000) return 10000;
    return 1000;
  }

  startPolling(targetTime: number): void {
    this.stop();
    const schedule = () => {
      const remaining = targetTime - getLocalTime();
      const interval = this.getPollingInterval(remaining);
      this.pollTimer = setTimeout(async () => {
        await this.sync();
        schedule();
      }, interval);
    };
    // Do an immediate sync, then schedule
    this.sync().then(() => schedule());
  }

  stop(): void {
    if (this.pollTimer !== null) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
  }

  getLastSyncState(): TimeSyncState | null {
    return this.lastSyncState;
  }
}
