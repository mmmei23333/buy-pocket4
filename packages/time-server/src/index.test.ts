import { describe, it, expect, beforeAll, afterAll, vi, beforeEach } from "vitest";
import { type Application } from "express";

var mocks = vi.hoisted(function() {
  return {
    mockFetchTaobaoTime: vi.fn().mockResolvedValue({ unix: 1718691634000, raw: "1718691634000" }),
    mockGetNtpOffset: vi.fn().mockResolvedValue({ offsetMs: -150, precisionMs: 50 }),
  };
});
var mockFetchTaobaoTime = mocks.mockFetchTaobaoTime;
var mockGetNtpOffset = mocks.mockGetNtpOffset;

vi.mock("./taobao-time.js", function() { return { fetchTaobaoTime: mocks.mockFetchTaobaoTime }; });
vi.mock("./ntp-sync.js", function() { return { getNtpOffset: mocks.mockGetNtpOffset, resetNtpSync: vi.fn() }; });

import { createApp } from "./index.js";

var BASE_TAOBAO_TIME = 1718691634000;
var BASE_NTP_OFFSET_MS = -150;
var BASE_PRECISION_MS = 50;

function setupSuccessMocks() {
  mockFetchTaobaoTime.mockResolvedValue({ unix: BASE_TAOBAO_TIME, raw: String(BASE_TAOBAO_TIME) });
  mockGetNtpOffset.mockResolvedValue({ offsetMs: BASE_NTP_OFFSET_MS, precisionMs: BASE_PRECISION_MS });
}

function createTestServer(app) {
  return new Promise(function(resolve) {
    var server = app.listen(0, function() {
      var addr = server.address();
      var port = typeof addr === "object" && addr ? addr.port : 3333;
      resolve({ port: port, close: function() { return new Promise(function(r) { server.close(function() { r(); }); }); } });
    });
  });
}

describe("Time Server API", function() {
  var app, port, closeServer;

  beforeAll(async function() {
    app = createApp();
    var s = await createTestServer(app);
    port = s.port;
    closeServer = s.close;
  });

  afterAll(async function() { await closeServer(); });
  beforeEach(function() { vi.clearAllMocks(); });

  describe("GET /api/time", function() {
    it("returns 200 with valid compensated time", async function() {
      setupSuccessMocks();
      var resp = await fetch("http://localhost:" + port + "/api/time");
      var body = await resp.json();
      expect(resp.status).toBe(200);
      expect(body.unix).toBeGreaterThan(1700000000000);
      expect(typeof body.iso).toBe("string");
      expect(new Date(body.iso).toISOString()).toBe(body.iso);
      expect(body.precision).toBeGreaterThanOrEqual(0);
      expect(body.unix).toBe(BASE_TAOBAO_TIME + BASE_NTP_OFFSET_MS);
    });

    it("returns same unix on second request within 1s (cache)", async function() {
      // Wait for any previously cached data to expire (TTL=1000ms)
      await new Promise(function(r) { setTimeout(r, 1100); });
      setupSuccessMocks();
      // First request: cold fetch, populates cache
      var b1 = await (await fetch("http://localhost:" + port + "/api/time")).json();
      // Second request within TTL: should use cache
      var b2 = await (await fetch("http://localhost:" + port + "/api/time")).json();
      expect(b2.unix).toBe(b1.unix);
      // fetchTaobaoTime should be called exactly once (by first request only)
      expect(mockFetchTaobaoTime).toHaveBeenCalledTimes(1);
    });

    it("returns 503 when Taobao API fails", async function() {
      mockFetchTaobaoTime.mockRejectedValue(new Error("Taobao timestamp API unreachable"));
      mockGetNtpOffset.mockResolvedValue({ offsetMs: -150, precisionMs: 50 });
      await new Promise(function(r) { setTimeout(r, 1100); });
      var resp = await fetch("http://localhost:" + port + "/api/time");
      expect(resp.status).toBe(503);
      var body = await resp.json();
      expect(body.error).toBe("time_unavailable");
      expect(body.message).toBe("Taobao timestamp API unreachable");
    });
  });

  describe("GET /api/sync", function() {
    it("returns t1/t2/t3 with t4 null", async function() {
      setupSuccessMocks();
      await new Promise(function(r) { setTimeout(r, 1100); });
      await fetch("http://localhost:" + port + "/api/time");
      var resp = await fetch("http://localhost:" + port + "/api/sync");
      var body = await resp.json();
      expect(resp.status).toBe(200);
      expect(body.t4).toBeNull();
      expect(typeof body.t1).toBe("number");
      expect(body.t1).toBeGreaterThan(0);
      expect(body.t2).toBeGreaterThan(0);
      expect(body.t3).toBeGreaterThan(0);
    });
  });

  describe("Rate Limiting", function() {
    it("returns 429 when limit exceeded", async function() {
      setupSuccessMocks();
      var freshApp = createApp();
      var fs2 = await createTestServer(freshApp);
      var freshPort = fs2.port;
      try {
        for (var i = 0; i < 60; i++) { await fetch("http://localhost:" + freshPort + "/api/time"); }
        var resp = await fetch("http://localhost:" + freshPort + "/api/time");
        expect(resp.status).toBe(429);
      } finally {
        await fs2.close();
      }
    });
  });
});
