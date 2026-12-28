import type { IEvidenceConfig } from "@wrtnlabs/evidence";

/** What every public viewer unit answers. */
const reference = {
  type: "markdown",
  files: [".agents/skills/contracts/clauses.md"],
  symbol: "h2",
  checklist: true,
  noEvidenceExclude: true,
  requireSatisfied: true,
} satisfies IEvidenceConfig["claims"][number]["reference"];

/** Every shipped module; `internal/**` holds no public unit. */
const files = [
  "**/*.ts",
  "**/*.tsx",
  "!internal/**",
  "!**/*.test.ts",
  "!**/*.test.tsx",
];

const config = {
  claims: [
    {
      name: "public viewer functions",
      type: "typescript",
      root: "src",
      files,
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md"],
      reference,
    },
  ],
  report: { limit: 500 },
} satisfies IEvidenceConfig;

export default config;
