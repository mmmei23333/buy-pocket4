import { defineConfig } from "vite";
import monkey from "vite-plugin-monkey";

export default defineConfig({
  plugins: [
    monkey({
      entry: "src/main.ts",
      userscript: {
        name: "抢购助手",
        namespace: "taobao-snipe",
        version: "0.1.0",
        description: "淘宝抢购助手 - 自动购物车结算",
        match: ["https://cart.taobao.com/*", "https://buy.taobao.com/*"],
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
