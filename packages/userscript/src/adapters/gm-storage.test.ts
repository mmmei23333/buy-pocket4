import { describe, it, expect, beforeEach } from "vitest";
import { GMStorageAdapter } from "./gm-storage.js";

declare function __gmClearAll(): void;

describe("GMStorageAdapter", () => {
  let storage: GMStorageAdapter<unknown>;

  beforeEach(() => {
    __gmClearAll();
    storage = new GMStorageAdapter();
  });

  it("should implement IStorage interface methods", () => {
    expect(storage.get).toBeInstanceOf(Function);
    expect(storage.set).toBeInstanceOf(Function);
    expect(storage.remove).toBeInstanceOf(Function);
  });

  it("should return null for a missing key", async () => {
    const result = await storage.get("nonexistent");
    expect(result).toBeNull();
  });

  it("should set and retrieve a value", async () => {
    await storage.set("myKey", { foo: "bar" });
    const result = await storage.get("myKey");
    expect(result).toEqual({ foo: "bar" });
  });

  it("should overwrite an existing key", async () => {
    await storage.set("key", "first");
    await storage.set("key", "second");
    const result = await storage.get("key");
    expect(result).toBe("second");
  });

  it("should remove a value", async () => {
    await storage.set("key", "value");
    await storage.remove("key");
    const result = await storage.get("key");
    expect(result).toBeNull();
  });

  it("should store different types", async () => {
    await storage.set("str", "hello");
    await storage.set("num", 42);
    await storage.set("bool", true);
    await storage.set("arr", [1, 2, 3]);

    expect(await storage.get("str")).toBe("hello");
    expect(await storage.get("num")).toBe(42);
    expect(await storage.get("bool")).toBe(true);
    expect(await storage.get("arr")).toEqual([1, 2, 3]);
  });

  it("should return null for a removed key", async () => {
    await storage.set("temp", "data");
    await storage.remove("temp");
    expect(await storage.get("temp")).toBeNull();
  });
});
