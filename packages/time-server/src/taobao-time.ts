export interface TaobaoTimeResult {
  unix: number;
  raw: string;
}

export async function fetchTaobaoTime(): Promise<TaobaoTimeResult> {
  try {
    const response = await fetch(
      "https://api.m.taobao.com/rest/api3.do?api=mtop.common.getTimestamp",
      { signal: AbortSignal.timeout(5000) }
    );

    if (!response.ok) {
      throw new Error("Taobao timestamp API unreachable");
    }

    const json = await response.json() as Record<string, unknown>;
    const raw = String(extractTimestamp(json));
    const unix = Number(raw);

    if (!Number.isFinite(unix) || unix < 1700000000000) {
      throw new Error("Taobao timestamp API returned invalid value");
    }

    return { unix, raw };
  } catch (error) {
    if (error instanceof Error && error.message.includes("Taobao timestamp API")) {
      throw error;
    }
    throw new Error("Taobao timestamp API unreachable", { cause: error });
  }
}

function extractTimestamp(json: Record<string, unknown>): number {
  // Taobao response: { api: "mtop.common.getTimestamp", v: "*", ret: ["SUCCESS::..."], data: { t: "1718691634000" } }
  const data = json.data as Record<string, unknown> | undefined;
  if (data && typeof data.t === "string") {
    return Number(data.t);
  }

  // Fallback: check ret array for embedded timestamp
  const ret = json.ret as string[] | undefined;
  if (Array.isArray(ret) && ret.length > 0) {
    const match = ret[0].match(/(d{13})/);
    if (match) return Number(match[1]);
  }

  throw new Error("Could not extract timestamp from Taobao response");
}
