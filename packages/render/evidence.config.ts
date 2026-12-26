import type { IEvidenceConfig } from "@wrtnlabs/evidence";

/** What every public render unit answers. */
const reference = {
  type: "markdown",
  files: [".agents/skills/contracts/clauses.md"],
  symbol: "h2",
  checklist: true,
  noEvidenceExclude: true,
} satisfies IEvidenceConfig["claims"][number]["reference"];

/** Every public source module; internals are answered through their callers. */
const files = [
  "**/*.ts",
  "!**/internal/**",
  "!**/*.test.ts",
  "!**/index.ts",
];

const config = {
  claims: [
    {
      name: "public render functions",
      type: "typescript",
      root: "src",
      files,
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md"],
      reference,
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export default config;
