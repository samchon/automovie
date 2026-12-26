import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const config = {
  claims: [
    {
      name: "physics services",
      type: "typescript",
      root: "src",
      files: ["services/**/*.ts", "!**/*.test.ts", "!services/index.ts"],
      symbol: "function",
      evidenceFiles: ["predicate/services/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/clauses.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
      },
    },
    {
      name: "public physics modules",
      type: "typescript",
      root: "src",
      files: [
        "fluid/**/*.ts",
        "physics/**/*.ts",
        "!**/*.test.ts",
        "!**/index.ts",
      ],
      symbol: "function",
      evidenceFiles: ["predicate/modules/**/*.md"],
      reference: {
        type: "markdown",
        files: [".agents/skills/contracts/clauses.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
      },
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export default config;
