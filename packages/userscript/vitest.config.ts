import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "@taobao-snipe/userscript",
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./src/tests/setup.ts"],
  },
});
