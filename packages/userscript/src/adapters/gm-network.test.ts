import { describe, it, expect, beforeEach } from "vitest";
import { GMNetworkAdapter } from "./gm-network.js";

declare function __gmXhrSetResponse(
  url: string,
  status: number,
  responseText: string,
): void;
declare function __gmXhrSetError(url: string): void;
declare function __gmClearAll(): void;

describe("GMNetworkAdapter", () => {
  let network: GMNetworkAdapter;

  beforeEach(() => {
    __gmClearAll();
    network = new GMNetworkAdapter();
  });

  it("should implement INetwork interface", () => {
    expect(network.fetch).toBeInstanceOf(Function);
  });

  it("should fetch JSON and return a Response", async () => {
    const data = { unix: 1700000000000, iso: "2025-01-01T00:00:00.000Z" };
    __gmXhrSetResponse(
      "http://localhost:3333/api/time",
      200,
      JSON.stringify(data),
    );

    const response = await network.fetch("http://localhost:3333/api/time");
    expect(response.ok).toBe(true);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body).toEqual(data);
  });

  it("should resolve text() correctly", async () => {
    __gmXhrSetResponse("http://example.com/text", 200, "hello world");

    const response = await network.fetch("http://example.com/text");
    const text = await response.text();
    expect(text).toBe("hello world");
  });

  it("should reject on network error", async () => {
    __gmXhrSetError("http://unreachable");

    await expect(network.fetch("http://unreachable")).rejects.toThrow();
  });

  it("should return correct status for non-200 responses", async () => {
    __gmXhrSetResponse(
      "http://example.com/not-found",
      404,
      JSON.stringify({ error: "Not Found" }),
    );

    const response = await network.fetch("http://example.com/not-found");
    expect(response.ok).toBe(false);
    expect(response.status).toBe(404);
  });

  it("should pass method and body from options", async () => {
    __gmXhrSetResponse("http://example.com/post", 201, "created");

    const response = await network.fetch("http://example.com/post", {
      method: "POST",
      body: JSON.stringify({ key: "value" }),
      headers: { "Content-Type": "application/json" },
    });
    expect(response.status).toBe(201);
    expect(await response.text()).toBe("created");
  });
});
