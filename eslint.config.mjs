import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// src/data/projects.ts, by alias or by relative path.
const PROJECT_DATA_FILE = "(^|/)data/projects(\\.ts)?$";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Components and pages ask the project layer (src/lib/projects.ts), which
  // hands out project views and case pages only. The raw project data
  // (src/data/projects.ts, by alias or by relative path) is read inside
  // src/lib/ alone, and the project layer's own modules stay behind
  // @/lib/projects.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/**", "src/data/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: PROJECT_DATA_FILE,
              message:
                "Read projects through the project layer (@/lib/projects), not the data file.",
            },
            {
              regex: "(^|/)data/ideas(\\.ts)?$",
              message:
                "Read ideas through the idea layer (@/lib/ideas), not the data file.",
            },
            {
              regex:
                "(^|/)lib/(case-page|project-files|build-inputs|build-log|site-check|adjacent)(\\.ts)?$",
              message:
                "This module is part of the project layer: import it through @/lib/projects.",
            },
          ],
        },
      ],
    },
  },
  // The tests hold the built site against the project data, so they may read
  // it: through tests/e2e/support/site.ts, the one file that imports the data
  // file.
  {
    files: ["tests/**/*.{ts,tsx,mjs}"],
    ignores: ["tests/e2e/support/site.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: PROJECT_DATA_FILE,
              message:
                "Get projects and the Project type from tests/e2e/support/site.ts, not the data file.",
            },
          ],
        },
      ],
    },
  },
  // The data layer is plain content: it imports only other data files.
  {
    files: ["src/data/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "(^@/|\\.\\./)(lib|components|app)(/|$)",
              message:
                "src/data holds content only: build links and derived values in src/lib.",
            },
          ],
        },
      ],
    },
  },
  // The lib layer sits under the components: it never imports them.
  {
    files: ["src/lib/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "(^@/|\\.\\./)(components|app)(/|$)",
              message:
                "src/lib must not depend on components or pages: move the shared type into src/lib.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "out-ended/**",
    "out-featured/**",
    "build/**",
    "next-env.d.ts",
    // Claude Code's worktrees hold whole checkouts with their own builds.
    ".claude/**",
  ]),
]);

export default eslintConfig;
