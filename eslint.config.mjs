import { FlatCompat } from "@eslint/eslintrc";
import jsxA11y from "eslint-plugin-jsx-a11y";
import react from "eslint-plugin-react";
import tseslint from "typescript-eslint";
import { fileURLToPath } from "node:url";

const baseDirectory = fileURLToPath(new URL(".", import.meta.url));
const compat = new FlatCompat({ baseDirectory });

const legacyIgnores = [
  ".next/**",
  "node_modules/**",
  "coverage/**",
  "playwright-report/**",
  "test-results/**",
  ".data/**",
  "archive/**",
  "output/**",
  "tmp/**",
  "onboarding-demo/**",
  ".agents/**",
  "next-env.d.ts",
];

export default tseslint.config(
  { ignores: legacyIgnores },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  ...tseslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked.map((config) => ({
    ...config,
    files: ["src/server/**/*.ts", "tests/**/*.ts", "scripts/**/*.ts"],
    languageOptions: {
      ...config.languageOptions,
      parserOptions: { projectService: true, tsconfigRootDir: baseDirectory },
    },
  })),
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "jsx-a11y": jsxA11y, react },
    rules: {
      ...jsxA11y.configs.recommended.rules,
      "react/no-danger": "error",
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    files: ["src/server/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@/server/db/*",
            "@/server/services/*",
            "@/server/adapters/*",
            "@/server/auth/*",
            "@/server/http/*",
            "@/app/*",
            "@/client/*",
            "@/components/*",
            "@/context/*",
            "next",
            "next/*",
            "react",
            "react/*",
          ],
        },
      ],
    },
  },
  {
    files: ["src/server/services/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: ["@/app/*", "@/client/*", "@/components/*", "@/context/*"],
        },
      ],
    },
  },
  {
    files: ["src/app/api/v1/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: ["@/server/db/*", "@/server/adapters/*"],
          paths: ["@/server/db", "@/server/adapters"],
        },
      ],
    },
  },
  {
    files: [
      "src/components/**/*.{ts,tsx}",
      "src/client/**/*.{ts,tsx}",
      "src/context/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: ["@/server/*", "*/server/*"],
        },
      ],
    },
  },
);
