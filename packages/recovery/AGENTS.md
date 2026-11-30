# Recovery

## Observe and reconstruct

`@automovie/recovery` fits curves and charts to registered triangles and reconstructs a model from the saved artifact. Put reusable evaluators in `engine` and contracts in `interface`. The production's tool publishes files and dispatches commands. Keep runtime dependencies limited to `engine` and `interface`, with `node:` and `three` imports outside `src/`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages) · [Mesh recovery](../../.agents/skills/3d-modeling/crafting/recovery.md).

Pass indexed triangles in millimetres to `AutoMovieRecoveryObservation.prepareInput`. Read the artifact from `observeMesh` and reconstruct in metres with `AutoMovieRecoveryReconstruction.reconstructModel`. Report unresolved domains in `partial` diagnostics. Put public operations under `src/<topic>/` and solvers under `internal/`.

## Verify

Establish independent calibration and recoverability before using generated views. [Product contract](../../.agents/skills/project/SKILL.md#representations).

Run the affected `test_recovery_` cases by topic, for example `pnpm test:esbuild --include test_recovery_curves`. [Validation](../../.agents/skills/development/validation.md).
