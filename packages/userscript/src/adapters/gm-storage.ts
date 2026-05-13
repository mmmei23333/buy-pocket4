import type { IStorage } from "@taobao-snipe/core";

declare function GM_setValue(key: string, value: unknown): void;
declare function GM_getValue(key: string, defaultValue?: unknown): unknown;
declare function GM_deleteValue(key: string): void;

export class GMStorageAdapter<T = unknown> implements IStorage<T> {
  async get(key: string): Promise<T | null> {
    return GM_getValue(key, null) as T | null;
  }

  async set(key: string, value: T): Promise<void> {
    GM_setValue(key, value);
  }

  async remove(key: string): Promise<void> {
    GM_deleteValue(key);
  }
}
