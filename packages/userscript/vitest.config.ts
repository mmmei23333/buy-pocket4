import { defineProject } from "vitest/config";
import { resolve } from "path";

export default defineProject({
  resolve: {
    alias: {
      '@taobao-snipe/core': resolve(__dirname, '../core/src/index.ts')
    }
  },
  test: {
    name: "@taobao-snipe/userscript",
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./src/tests/setup.ts"],
  },
});
