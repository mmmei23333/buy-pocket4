import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "time-server",
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
