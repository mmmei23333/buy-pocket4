import { defineConfig } from "vite";
import monkey from "vite-plugin-monkey";

export default defineConfig({
  plugins: [
    monkey({
      entry: "src/main.ts",
      userscript: {
        name: "Taobao Snipe Helper",
        namespace: "taobao-snipe",
        version: "0.1.0",
        description: "Taobao auto-purchase sniper",
        match: ["https://cart.taobao.com/*", "https://buy.taobao.com/*", "https://cashier.alipay.com/*", "https://excashier.alipay.com/*"],
        "run-at": "document-start",
        grant: [
          "GM_setValue",
          "GM_getValue",
          "GM_deleteValue",
          "GM_xmlhttpRequest",
          "GM_addStyle",
          "GM_notification",
        ],
        connect: ["localhost", "127.0.0.1"],
      },
      build: {
        fileName: "taobao-snipe.user.js",
      },
    }),
  ],
});