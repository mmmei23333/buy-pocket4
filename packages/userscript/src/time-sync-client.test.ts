import { describe, it, expect, beforeEach, vi } from "vitest";
import { TimeSyncClient } from "./time-sync-client.js";
import { getLocalTime, computeLocalOffset } from "@taobao-snipe/core";

describe("TimeSyncClient", () => {
  let mockFetch: ReturnType<typeof vi.fn>;
  let client: TimeSyncClient;
  let stateChanges: Array<{ offset: number; label: string }>;

  beforeEach(() => {
    stateChanges = [];
    mockFetch = vi.fn();
    client = new TimeSyncClient(
      { fetch: mockFetch },
      "http://localhost:3333",
      (offset, label) => stateChanges.push({ offset, label }),
    );
  });

  it("should sync and compute offset from server response", async () => {
    const serverTime = Date.now() + 500;
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ unix: serverTime }), { status: 200 }),
    );

    await client.sync();

    expect(mockFetch).toHaveBeenCalledWith("http://localhost:3333/api/time");
    expect(stateChanges.length).toBeGreaterThanOrEqual(1);
    expect(client.getLastSyncState()).not.toBeNull();
  });

  it("should set syncLabel healthy when precision <= 100ms", async () => {
    const serverTime = Date.now() + 50; // small offset
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ unix: serverTime }), { status: 200 }),
    );

    await client.sync();
    expect(stateChanges[stateChanges.length - 1].label).toBe("healthy");
  });

  it("should enter degraded mode on fetch failure with last state", async () => {
    const serverTime = Date.now() + 100;
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ unix: serverTime }), { status: 200 }),
    );
    await client.sync();

    mockFetch.mockRejectedValueOnce(new Error("Network error"));
    await client.sync();

    expect(stateChanges[stateChanges.length - 1].label).toBe("degraded");
  });

  it("should set syncLabel failed on first sync failure", async () => {
    mockFetch.mockRejectedValueOnce(new Error("Network error"));
    await client.sync();

    expect(stateChanges[stateChanges.length - 1].label).toBe("failed");
  });

  it("should return correct polling intervals per TIME-03", () => {
    expect(client.getPollingInterval(600000)).toBe(30000);
    expect(client.getPollingInterval(300001)).toBe(30000);
    expect(client.getPollingInterval(300000)).toBe(10000);
    expect(client.getPollingInterval(120000)).toBe(10000);
    expect(client.getPollingInterval(60001)).toBe(10000);
    expect(client.getPollingInterval(60000)).toBe(1000);
    expect(client.getPollingInterval(10000)).toBe(1000);
  });
});
