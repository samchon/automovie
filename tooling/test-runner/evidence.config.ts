// Not used for a while: the evidence workflow is disabled.
import { type IEvidenceConfig } from "@wrtnlabs/evidence";

const helpers: string[] = [
  "src/support/motions/motionHumanFrame.ts",
  "src/support/motions/motionHumanLaw.ts",
  "src/support/motions/motionHumanLawCovering.ts",
  "src/support/motions/motionHumanLawSweep.ts",
  "src/support/motions/motionHumanLawSweepCell.ts",
  "src/support/motions/motionHumanRefusal.ts",
  "src/support/motions/motionHumanRepeat.ts",
  "src/features/internal/throwsError.ts",
];

/** Test scenarios answer the testing checklist; maintained motion helpers answer the documentation, design and implementation checklists. */
export default {
  severity: "error",
  claims: [
    {
      name: "test scenarios",
      type: "typescript",
      files: ["src/features/**/test_*.ts"],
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
