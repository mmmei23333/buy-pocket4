import { describe, it, expect, beforeEach } from "vitest";
import { GMNotificationAdapter } from "./gm-notification.js";

declare var __gmNotificationCalls: Array<{
  title: string;
  message: string;
  type: string;
}>;
declare function __gmClearAll(): void;

describe("GMNotificationAdapter", () => {
  let notifier: GMNotificationAdapter;

  beforeEach(() => {
    __gmClearAll();
    notifier = new GMNotificationAdapter();
  });

  it("should implement INotification interface", () => {
    expect(notifier.notify).toBeInstanceOf(Function);
  });

  it("should call GM_notification with title and message text for success type", async () => {
    await notifier.notify("成功", "下单完成", "success");
    expect(__gmNotificationCalls).toHaveLength(1);
    expect(__gmNotificationCalls[0].title).toBe("成功");
    expect(__gmNotificationCalls[0].message).toBe("下单完成");
  });

  it("should highlight error notifications", async () => {
    await notifier.notify("错误", "触发风控", "error");
    expect(__gmNotificationCalls[0].type).toBe("error");
  });

  it("should not highlight info notifications", async () => {
    await notifier.notify("提示", "同步完成", "info");
    expect(__gmNotificationCalls[0].type).toBe("info");
  });

  it("should record multiple notifications", async () => {
    await notifier.notify("A", "msg", "info");
    await notifier.notify("B", "msg", "success");
    await notifier.notify("C", "msg", "error");
    expect(__gmNotificationCalls).toHaveLength(3);
    expect(__gmNotificationCalls[0].type).toBe("info");
    expect(__gmNotificationCalls[2].type).toBe("error");
  });
});
