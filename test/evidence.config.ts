// Not used for a while: the evidence workflow is disabled.
import { type IEvidenceConfig } from "@wrtnlabs/evidence";

const helpers: string[] = [
  "src/internal/motions/motionHumanFrame.ts",
  "src/internal/motions/motionHumanLaw.ts",
];

/** Test scenarios answer the testing checklist; maintained motion helpers answer the documentation, design and implementation checklists. */
export default {
  severity: "error",
  claims: [
    {
      name: "test scenarios",
      type: "typescript",
      files: ["src/integration/**/test_*.ts"],
      symbol: "function",
      reference: {
        type: "markdown",
        root: "../.agents/skills",
        files: [
          "contracts/development/common.md",
          "contracts/development/testing.md",
        ],
        symbol: "h2",
        checklist: true,
      },
    },
    {
      name: "motion helper documentation",
      type: "typescript",
      files: helpers,
      symbol: ["type", "function"],
      reference: {
        type: "markdown",
        root: "../.agents/skills",
        files: ["contracts/development/common.md"],
        symbol: "h2",
        checklist: true,
      },
    },
    {
      name: "motion helper types",
      type: "typescript",
      files: helpers,
      symbol: "type",
      reference: {
        type: "markdown",
        root: "../.agents/skills",
        files: ["contracts/development/design.md"],
        symbol: "h2",
        checklist: true,
      },
    },
    {
      name: "motion helper functions",
      type: "typescript",
      files: helpers,
      symbol: "function",
      reference: {
        type: "markdown",
        root: "../.agents/skills",
        files: ["contracts/development/implementation.md"],
        symbol: "h2",
        checklist: true,
      },
    },
  ],
} satisfies IEvidenceConfig;
