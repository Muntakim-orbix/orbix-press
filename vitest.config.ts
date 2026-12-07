import { fileURLToPath } from "node:url";
import { defineConfig, defineProject } from "vitest/config";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      defineProject({
        resolve: { alias },
        test: {
          name: "unit",
          environment: "node",
          include: [
            "tests/unit/**/*.test.ts",
            "tests/unit/**/*.test.tsx",
            "tests/component/**/*.test.tsx",
          ],
          setupFiles: ["tests/setup.ts"],
        },
      }),
      defineProject({
        resolve: { alias },
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          setupFiles: ["tests/integration/setup.ts"],
        },
      }),
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/server/domain/**/*.ts", "src/server/services/**/*.ts", "src/client/**/*.ts"],
      thresholds: { lines: 75, branches: 70, functions: 70, statements: 75 },
    },
  },
});
