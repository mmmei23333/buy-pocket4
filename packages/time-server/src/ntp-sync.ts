import { NtpTimeSync } from "ntp-time-sync";

export interface NtpOffsetResult {
  offsetMs: number;
  precisionMs: number;
}

let syncInstance: NtpTimeSync | null = null;

function getSyncInstance(): NtpTimeSync {
  if (!syncInstance) {
    syncInstance = NtpTimeSync.getInstance({
      servers: ["ntp.aliyun.com", "pool.ntp.org"],
    });
  }
  return syncInstance;
}

export async function getNtpOffset(): Promise<NtpOffsetResult> {
  const sync = getSyncInstance();
  const result = await sync.getTime();
  // getTime() returns { now: string, offset: number, precision: number }
  // offset is already in milliseconds
  return {
    offsetMs: result.offset,
    precisionMs: result.precision,
  };
}

export function resetNtpSync(): void {
  syncInstance = null;
}
