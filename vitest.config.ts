import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environment: "node",
    reporters: ["default"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/lib/**/*.ts"],
      exclude: ["src/lib/shipos/hf-models.ts", "src/lib/shipos/competitors.ts"],
      thresholds: {
        lines: 40,
        functions: 40,
        branches: 30,
      },
    },
  },
});
