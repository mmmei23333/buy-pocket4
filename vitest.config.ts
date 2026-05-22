import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: ["packages/time-server", "packages/core", "packages/userscript", "packages/extension"],
  },
});
