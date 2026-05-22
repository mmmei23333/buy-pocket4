import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";

const { mockFetchTaobaoTime, mockGetNtpOffset } = vi.hoisted(() => ({
  mockFetchTaobaoTime: vi.fn(),
  mockGetNtpOffset: vi.fn(),
}));

vi.mock("./taobao-time.js", () => ({ fetchTaobaoTime: mockFetchTaobaoTime }));
vi.mock("./ntp-sync.js", () => ({ getNtpOffset: mockGetNtpOffset }));

import { createApp } from "./index.js";
import type { Express } from "express";
import type { Server } from "http";

function setupSuccessMocks() {
  mockFetchTaobaoTime.mockResolvedValue({ unix: 1700000000000, iso: "2023-11-15T00:00:00.000Z" });
  mockGetNtpOffset.mockResolvedValue({ offsetMs: -150, precisionMs: 50 });
}

describe("Time Server API", () => {
  let app: Express;
  let server: Server;
  let port: number;

  beforeAll(async () => {
    app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === "object") port = addr.port;
        resolve();
      });
    });
  });

  afterAll(() => {
    if (server) server.close();
  });

  describe("GET /api/time", () => {
    it("returns compensated time when both sources succeed", async () => {
      setupSuccessMocks();
      await new Promise((r) => setTimeout(r, 1100));
      const resp = await fetch(`http://localhost:${port}/api/time`);
      expect(resp.status).toBe(200);
      const body = await resp.json();
      expect(body.source).toBe("taobao");
      expect(typeof body.unix).toBe("number");
      expect(typeof body.precision).toBe("number");
    });

    it("caches results within TTL", async () => {
      setupSuccessMocks();
      const b1 = await (await fetch(`http://localhost:${port}/api/time`)).json();
      const b2 = await (await fetch(`http://localhost:${port}/api/time`)).json();
      expect(b2.unix).toBe(b1.unix);
      expect(mockFetchTaobaoTime).toHaveBeenCalledTimes(1);
    });

    it("falls back to local time when Taobao API fails", async () => {
      mockFetchTaobaoTime.mockRejectedValue(new Error("Taobao timestamp API unreachable"));
      mockGetNtpOffset.mockResolvedValue({ offsetMs: -150, precisionMs: 50 });
      await new Promise((r) => setTimeout(r, 1100));
      const resp = await fetch(`http://localhost:${port}/api/time`);
      expect(resp.status).toBe(200);
      const body = await resp.json();
      expect(body.source).toBe("local");
      expect(typeof body.unix).toBe("number");
    });
  });

  describe("GET /api/sync", () => {
    it("returns t1/t2/t3 with t4 null", async () => {
      setupSuccessMocks();
      await new Promise((r) => setTimeout(r, 1100));
      await fetch(`http://localhost:${port}/api/time`);
      const resp = await fetch(`http://localhost:${port}/api/sync`);
      expect(resp.status).toBe(200);
      const body = await resp.json();
      expect(typeof body.t1).toBe("number");
      expect(typeof body.t2).toBe("number");
      expect(typeof body.t3).toBe("number");
      expect(body.t4).toBeNull();
    });
  });

  describe("GET /", () => {
    it("returns HTML homepage", async () => {
      setupSuccessMocks();
      const resp = await fetch(`http://localhost:${port}/`);
      expect(resp.status).toBe(200);
      const text = await resp.text();
      expect(text).toContain("Taobao Snipe");
    });
  });
});