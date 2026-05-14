import express, { type Request, type Response, type Express } from "express";
import rateLimit from "express-rate-limit";
import { fetchTaobaoTime } from "./taobao-time.js";
import { getNtpOffset } from "./ntp-sync.js";
import { createCache, type CachedTime } from "./cache.js";

const CACHE_TTL_MS = 1000;
const REFRESH_INTERVAL_MS = 60000;

const cache = createCache(CACHE_TTL_MS);

export interface TimeResponse {
  unix: number;
  iso: string;
  precision: number;
}

export interface SyncResponse {
  t1: number;
  t2: number;
  t3: number;
  t4: null;
}

export interface ErrorResponse {
  error: string;
  message: string;
}

async function refreshCache(): Promise<void> {
  try {
    const [taobaoTime, ntpOffset] = await Promise.all([
      fetchTaobaoTime(),
      getNtpOffset(),
    ]);

    const cached: CachedTime = { taobaoTime, ntpOffset };
    cache.set(cached);
  } catch {
    // Eager refresh failures are silent -- serve error on request
    // SAFE-05: no logging
  }
}

function computeTime(entry: { value: CachedTime }): TimeResponse {
  const { value } = entry;
  const compensatedMs = value.taobaoTime.unix + value.ntpOffset.offsetMs;
  return {
    unix: compensatedMs,
    iso: new Date(compensatedMs).toISOString(),
    precision: value.ntpOffset.precisionMs,
  };
}

export function createApp(): Express {
  const app = express();

  // Rate limiting: 60 req/min per IP (D-08)
  const limiter = rateLimit({
    windowMs: 60000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use(limiter);

  // GET /api/time -- compensated Taobao server time (D-05)
  app.get("/api/time", async (_req: Request, res: Response) => {
    try {
      // Check fresh cache first
      const cached = cache.get();
      if (cached) {
        res.json(computeTime(cached));
        return;
      }

      // Cold start or cache expired -- fetch both sources
      const [taobaoTime, ntpOffset] = await Promise.all([
        fetchTaobaoTime(),
        getNtpOffset(),
      ]);

      const newEntry: CachedTime = { taobaoTime, ntpOffset };
      cache.set(newEntry);

      res.json(computeTime({ value: newEntry }));
    } catch {
      // Degraded fallback: use local time if Taobao/NTP unreachable
      const fallback: CachedTime = {
        taobaoTime: { unix: Date.now(), raw: String(Date.now()) },
        ntpOffset: { offsetMs: 0, precisionMs: 999 },
      };
      cache.set(fallback);
      const entry = cache.get()!;
      res.json(computeTime(entry));
    }
  });

  // GET /api/sync -- NTP-style round-trip timestamps (D-06)
  app.get("/api/sync", (_req: Request, res: Response) => {
    const t1 = Date.now();
    const cached = cache.get();
    const t2 = cached ? computeTime(cached).unix : Date.now();
    const t3 = Date.now();

    res.json({
      t1,
      t2,
      t3,
      t4: null,
    } satisfies SyncResponse);
  });

  return app;
}

// Eager startup refresh (D-06) with timeout: don't block server startup
async function eagerRefresh(): Promise<void> {
  await Promise.race([
    refreshCache(),
    new Promise<void>((resolve) => setTimeout(resolve, 8000)),
  ]);
}

// Start server if this is the main module
const PORT = Number(process.env.PORT) || 3333;

if (process.env.VITEST === undefined) {
  eagerRefresh().finally(() => {
    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`[time-server] listening on http://localhost:${PORT}`);
      console.log(`[time-server] endpoints: GET /api/time, GET /api/sync`);
    });

    // Periodic background refresh (D-06)
    setInterval(() => {
      refreshCache().catch(() => {
        // Silent -- SAFE-05
      });
    }, REFRESH_INTERVAL_MS);
  });
}
