import type { IEvidenceConfig } from "@wrtnlabs/evidence";

/** What every public recovery unit answers. */
const reference = {
  type: "markdown",
  files: [".agents/skills/contracts/clauses.md"],
  symbol: "h2",
  checklist: true,
  noEvidenceExclude: true,
  requireSatisfied: true,
} satisfies IEvidenceConfig["claims"][number]["reference"];

const files = ["**/*.ts", "!internal/**", "!**/*.test.ts"];

const config = {
  claims: [
    {
      name: "public recovery functions",
      type: "typescript",
      root: "src",
      files,
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md"],
      reference,
    },
    {
      name: "public recovery members and constants",
      type: "typescript",
      root: "src",
      files,
      symbol: "property",
      evidenceFiles: ["predicate/**/*.md"],
      reference,
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export default config;
