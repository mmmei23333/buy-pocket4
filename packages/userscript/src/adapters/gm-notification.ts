import type { INotification } from "@taobao-snipe/core";

declare function GM_notification(details: {
  title: string;
  text: string;
  highlight?: boolean;
}): void;

export class GMNotificationAdapter implements INotification {
  async notify(
    title: string,
    message: string,
    type: "success" | "error" | "info",
  ): Promise<void> {
    GM_notification({
      title,
      text: message,
      highlight: type === "error",
    });
  }
}
