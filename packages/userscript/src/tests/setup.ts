/**
 * Test setup for userscript vitest jsdom environment.
 * Provides mock GM_* globals backed by Map for isolated testing.
 */

const gmStore = new Map<string, unknown>();

let gmXhrShouldError = false;
const gmXhrResponses = new Map<
  string,
  {
    status: number;
    responseText: string;
    readyState: number;
    responseHeaders: string;
  }
>();

// Mock GM_setValue
(globalThis as unknown as Record<string, unknown>).GM_setValue = (
  key: string,
  value: unknown,
): void => {
  gmStore.set(key, value);
};

// Mock GM_getValue
(globalThis as unknown as Record<string, unknown>).GM_getValue = (
  key: string,
  defaultValue?: unknown,
): unknown => {
  if (gmStore.has(key)) return gmStore.get(key);
  return defaultValue !== undefined ? defaultValue : null;
};

// Mock GM_deleteValue
(globalThis as unknown as Record<string, unknown>).GM_deleteValue = (
  key: string,
): void => {
  gmStore.delete(key);
};

// Controllable GM_xmlhttpRequest mock
(globalThis as unknown as Record<string, unknown>).__gmXhrSetResponse = (
  url: string,
  status: number,
  responseText: string,
): void => {
  gmXhrResponses.set(url, {
    status,
    responseText,
    readyState: 4,
    responseHeaders: "Content-Type: application/json",
  });
};

(globalThis as unknown as Record<string, unknown>).__gmXhrSetError = (
  _url: string,
): void => {
  gmXhrShouldError = true;
};

(globalThis as unknown as Record<string, unknown>).GM_xmlhttpRequest = (
  details: {
    method?: string;
    url: string;
    headers?: Record<string, string>;
    data?: string;
    onload?: (response: {
      status: number;
      responseText: string;
      readyState: number;
      responseHeaders: string;
      finalUrl: string;
    }) => void;
    onerror?: (err: Error) => void;
  },
): { abort: () => void } => {
  if (gmXhrShouldError || !gmXhrResponses.has(details.url)) {
    if (details.onerror) {
      details.onerror(new Error("Network error"));
    }
    return { abort: () => {} };
  }

  const resp = gmXhrResponses.get(details.url)!;
  const responseObj = {
    status: resp.status,
    responseText: resp.responseText,
    readyState: resp.readyState,
    responseHeaders: resp.responseHeaders,
    finalUrl: details.url,
  };

  if (details.onload) {
    details.onload(responseObj);
  }
  return { abort: () => {} };
};

// Mock GM_notification - call recorder
const notificationCalls: Array<{
  title: string;
  message: string;
  type: string;
}> = [];

(globalThis as unknown as Record<string, unknown>).GM_notification = (details: {
  title: string;
  text: string;
  highlight?: boolean;
}): void => {
  notificationCalls.push({
    title: details.title,
    message: details.text,
    type: details.highlight ? "error" : "info",
  });
};

(globalThis as unknown as Record<string, unknown>).__gmNotificationCalls =
  notificationCalls;

// Mock GM_addStyle - call recorder
const addStyleCalls: string[] = [];

(globalThis as unknown as Record<string, unknown>).GM_addStyle = (
  css: string,
): void => {
  addStyleCalls.push(css);
};

(globalThis as unknown as Record<string, unknown>).__gmAddStyleCalls =
  addStyleCalls;

// Mock AudioContext for sound unit tests (Web Audio API not available in jsdom)
(globalThis as any).AudioContext = class {
  state = "running";
  createOscillator() {
    return {
      type: "sine" as const,
      frequency: { setValueAtTime(_t: number, _f: number) {}, linearRampToValueAtTime(_f: number, _t: number) {} },
      connect(_n?: any) {},
      start(_t?: number) {},
      stop(_t?: number) {},
    };
  }
  createGain() {
    return {
      gain: { setValueAtTime(_v: number, _t: number) {}, linearRampToValueAtTime(_v: number, _t: number) {} },
      connect(_n?: any) {},
    };
  }
  resume() { this.state = "running"; return Promise.resolve(); }
  close() { this.state = "closed"; return Promise.resolve(); }
  get destination() { return {}; }
};

// Clear all mocks between tests
(globalThis as unknown as Record<string, unknown>).__gmClearAll = (): void => {
  gmStore.clear();
  gmXhrResponses.clear();
  gmXhrShouldError = false;
  notificationCalls.length = 0;
  addStyleCalls.length = 0;
};
