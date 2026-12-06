# Recovery

`@automovie/recovery` fits curves and charts to registered triangles and reconstructs a model from the saved artifact. Reusable evaluators belong to `engine`, contracts to `interface`, and file publication and command dispatch to the production's tool. [Package boundaries](../../.agents/skills/project/SKILL.md#packages) · [Mesh recovery](../../.agents/skills/3d-modeling/crafting/recovery.md)

## Code

Depend at runtime only on `engine` and `interface`, and keep `node:` and `three` imports out of `src/`. Put public operations under `src/<topic>/` and solvers under its `internal/`. [Algorithms](../../.agents/skills/development/convention.md#algorithms)

Pass indexed triangles in millimetres to `AutoMovieRecoveryObservation.prepareInput`. Read the artifact from `observeMesh`, and reconstruct in metres with `AutoMovieRecoveryReconstruction.reconstructModel`. Report unresolved domains in `partial` diagnostics.

## Verify

Run the affected `test_recovery_` cases by topic, as in `pnpm test:esbuild --include test_recovery_curves`. [Testing](../../.agents/skills/development/testing/SKILL.md)
