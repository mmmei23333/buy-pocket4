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
  source: "taobao" | "local";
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
  source: "local";
  unix: number;
  iso: string;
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
    // Silent -- fallback on request
  }
}

function computeTime(entry: { value: CachedTime }): TimeResponse {
  const { value } = entry;
  const compensatedMs = value.taobaoTime.unix + value.ntpOffset.offsetMs;
  return {
    unix: compensatedMs,
    iso: new Date(compensatedMs).toISOString(),
    precision: value.ntpOffset.precisionMs,
    source: "taobao",
  };
}

function localTimeResponse(): TimeResponse {
  const now = Date.now();
  return {
    unix: now,
    iso: new Date(now).toISOString(),
    precision: 50,
    source: "local",
  };
}

export function createApp(): Express {
  const app = express();

  const limiter = rateLimit({
    windowMs: 60000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use(limiter);

  // Root page
  app.get("/", (_req: Request, res: Response) => {
    res.type("html").send(`<!DOCTYPE html>
<html lang="zh">
<head><meta charset="UTF-8"><title>Taobao Snipe - Time Server</title>
<style>
  body { font-family: -apple-system, sans-serif; max-width: 600px; margin: 60px auto; padding: 20px; background: #111; color: #eee; }
  h1 { color: #0ea5e9; } h2 { color: #94a3b8; font-size: 14px; }
  .endpoint { background: #1e293b; padding: 12px; margin: 8px 0; border-radius: 6px; font-family: monospace; }
  .method { color: #2ed573; } .path { color: #f8fafc; }
  pre { background: #0f172a; padding: 12px; border-radius: 6px; overflow-x: auto; }
</style></head>
<body>
  <h1>Taobao Snipe Helper</h1>
  <h2>Time Synchronization Server v0.1</h2>
  <div class="endpoint"><span class="method">GET</span> <span class="path">/api/time</span> - Compensated time with precision</div>
  <div class="endpoint"><span class="method">GET</span> <span class="path">/api/sync</span> - NTP-style round-trip timestamps</div>
  <pre id="result">loading...</pre>
  <script>
    fetch('/api/time').then(r=>r.json()).then(d=>{
      document.getElementById('result').textContent = JSON.stringify(d, null, 2);
    }).catch(e=>{ document.getElementById('result').textContent = 'Error: ' + e });
  </script>
</body></html>`);
  });

  // GET /api/time
  app.get("/api/time", async (_req: Request, res: Response) => {
    try {
      const cached = cache.get();
      if (cached) {
        res.json(computeTime(cached));
        return;
      }

      const [taobaoTime, ntpOffset] = await Promise.all([
        fetchTaobaoTime(),
        getNtpOffset(),
      ]);

      const newEntry: CachedTime = { taobaoTime, ntpOffset };
      cache.set(newEntry);
      res.json(computeTime({ value: newEntry }));
    } catch {
      // Fallback: return local time when Taobao/NTP unavailable
      const local = localTimeResponse();
      res.json(local);
    }
  });

  // GET /api/sync
  app.get("/api/sync", (_req: Request, res: Response) => {
    const t1 = Date.now();
    const cached = cache.get();
    const t2 = cached ? computeTime(cached).unix : Date.now();
    const t3 = Date.now();

    res.json({ t1, t2, t3, t4: null } satisfies SyncResponse);
  });

  return app;
}

async function eagerRefresh(): Promise<void> {
  await Promise.race([
    refreshCache(),
    new Promise<void>((resolve) => setTimeout(resolve, 8000)),
  ]);
}

const PORT = Number(process.env.PORT) || 3333;

if (process.env.VITEST === undefined) {
  eagerRefresh().finally(() => {
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`[time-server] listening on http://localhost:${PORT}`);
    });
    setInterval(() => {
      refreshCache().catch(() => {});
    }, REFRESH_INTERVAL_MS);
  });
}