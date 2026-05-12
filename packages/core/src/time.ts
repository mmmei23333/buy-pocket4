/**
 * TIME-04: Client-side time utilities.
 *
 * Uses performance.now() for monotonic countdown timing (unaffected by system
 * clock adjustments) and Date.now() for wall-clock time sync offset computation.
 *
 * @see PITFALLS.md Pitfall 3 for why performance.now() is essential.
 * @see ARCHITECTURE.md Pattern 3 for time synchronization flow.
 */

/**
 * Snapshot of the local time synchronization state.
 *
 * Captured once per sync cycle and used until the next refresh.
 */
export interface TimeSyncState {
  /** Last known compensated server time (serverTime + localOffset at sync moment). */
  serverTime: number;

  /**
   * Offset between server time and local clock: serverTime - Date.now().
   * Positive means the local clock is behind the server.
   * Negative means the local clock is ahead of the server.
   */
  localOffset: number;

  /** Server-reported precision estimate in milliseconds. */
  precisionMs: number;

  /** Local Date.now() timestamp at the moment of synchronization. */
  lastSyncAt: number;
}

/**
 * Return the high-resolution monotonic clock value.
 *
 * Uses performance.now(), which:
 * - Is unaffected by system clock adjustments (daylight saving, NTP steps)
 * - Has sub-millisecond precision
 * - Starts counting from page navigation, making it ideal for countdown timers
 *
 * @returns The number of milliseconds since the page origin time.
 */
export function getMonotonicTime(): number {
  return performance.now();
}

/**
 * Return the current wall-clock time in milliseconds since Unix epoch.
 *
 * Uses Date.now(), which reflects the system clock and is subject to:
 * - NTP adjustments
 * - Daylight saving transitions
 * - Manual clock changes
 *
 * Use this for time sync offset computation (paired with server time).
 * Do NOT use this for countdown timing -- use getMonotonicTime() instead.
 *
 * @returns Milliseconds since Unix epoch at the moment of the call.
 */
export function getLocalTime(): number {
  return Date.now();
}

/**
 * Compute the offset between server time and local time.
 *
 * offset = serverTimeMs - localTimeMs
 *
 * @param serverTimeMs - The compensated server timestamp (milliseconds since Unix epoch).
 * @param localTimeMs - The local Date.now() value captured at the same moment.
 * @returns The offset in milliseconds. Positive means local is behind; negative means ahead.
 */
export function computeLocalOffset(serverTimeMs: number, localTimeMs: number): number {
  return serverTimeMs - localTimeMs;
}

/**
 * Return the effective (compensated) current time.
 *
 * effectiveTime = Date.now() + localOffset
 *
 * This is the time used for trigger decisions during the sniping loop.
 * When effectiveTime >= targetTime, the sniping sequence fires.
 *
 * @param localOffset - The pre-computed offset (from computeLocalOffset or a TimeSyncState).
 * @returns The compensated time in milliseconds since Unix epoch.
 */
export function getEffectiveTime(localOffset: number): number {
  return Date.now() + localOffset;
}
