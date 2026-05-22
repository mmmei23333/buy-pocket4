import type { INetwork } from "@taobao-snipe/core";

declare function GM_xmlhttpRequest(details: {
  method?: string;
  url: string;
  headers?: Record<string, string>;
  data?: string;
  timeout?: number;
  onload?: (response: {
    status: number;
    responseText: string;
    readyState: number;
    responseHeaders: string;
    finalUrl: string;
  }) => void;
  onerror?: (err: Error) => void;
  ontimeout?: () => void;
}): { abort: () => void };

export class GMNetworkAdapter implements INetwork {
  async fetch(url: string, options?: RequestInit): Promise<Response> {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: options?.method ?? "GET",
        url,
        headers: options?.headers as Record<string, string> | undefined,
        data: options?.body as string | undefined,
        timeout: 5000,
        onload: (resp) => {
          const headers = new Headers();
          if (resp.responseHeaders) {
            resp.responseHeaders.split("\r\n").forEach((line) => {
              const colonIdx = line.indexOf(":");
              if (colonIdx > 0) {
                const key = line.substring(0, colonIdx).trim();
                const value = line.substring(colonIdx + 1).trim();
                headers.set(key, value);
              }
            });
          }
          resolve(
            new Response(resp.responseText, {
              status: resp.status,
              headers,
            }),
          );
        },
        onerror: (err) => reject(err),
        ontimeout: () => reject(new Error("Request timeout")),
      });
    });
  }
}
