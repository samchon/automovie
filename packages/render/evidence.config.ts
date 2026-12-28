import type { IEvidenceConfig } from "@wrtnlabs/evidence";

/** What every public render unit answers. */
const reference = {
  type: "markdown",
  files: [".agents/skills/contracts/clauses.md"],
  symbol: "h2",
  checklist: true,
  noEvidenceExclude: true,
  requireSatisfied: true,
} satisfies IEvidenceConfig["claims"][number]["reference"];

/** Every public source module; internals are answered through their callers. */
const files = ["**/*.ts", "!**/internal/**", "!**/*.test.ts"];

const evidenceConfig = {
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
    {
      name: "render work",
      type: "markdown",
      files: ["AGENTS.md"],
      symbol: "file",
      evidenceFiles: ["predicate/**/*.md"],
      reference: {
        type: "markdown",
        root: "../compiler",
        files: [".agents/skills/contracts/work.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
        requireSatisfied: true,
      },
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export { evidenceConfig as "evidence.config", evidenceConfig as default };
