import type { IEvidenceConfig } from "@wrtnlabs/evidence";

const config = {
  claims: [
    {
      name: "engine services",
      type: "typescript",
      root: "src",
      files: [
        "services/AutoMoviePhysicsClearancePreparing.ts",
        "services/AutoMoviePhysicsClearanceProof.ts",
        "services/AutoMoviePhysicsClearanceReading.ts",
        "services/AutoMoviePhysicsFlight.ts",
        "services/AutoMoviePhysicsFlightTiming.ts",
        "services/AutoMoviePhysicsImpact.ts",
        "services/AutoMoviePhysicsInfluenceMeasuring.ts",
        "services/AutoMoviePhysicsInfluencePreparing.ts",
        "services/AutoMoviePhysicsLooseSimulation.ts",
        "services/AutoMoviePhysicsWaySearch.ts",
      ],
      symbol: "function",
      evidenceFiles: ["predicate/**/*.md"],
      reference: {
        type: "markdown",
        root: "../..",
        files: [".agents/skills/engine-contracts/clauses.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
      },
    },
  ],
  report: { limit: 50 },
} satisfies IEvidenceConfig;

export default config;
