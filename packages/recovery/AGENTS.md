# Recovery

`@automovie/recovery` reconstructs models from registered triangles and derives editable Human parameters from confirmed photo marks and optional portrait estimates. Reusable evaluators belong to `core`, contracts to `interface`, and file publication and command dispatch to the production's tool. [Package boundaries](../../.agents/skills/project/SKILL.md#packages) · [Mesh recovery](../../.agents/skills/3d-modeling/crafting/recovery.md)

## Code

Depend at runtime only on `core` and `interface`, with no `three` imports in `src/`. [Algorithms](../../.agents/skills/development/convention.md#algorithms)

Pass indexed triangles in millimetres to `AutoMovieRecoveryObservation.prepareInput`. Read the artifact from `observeMesh`, and reconstruct in metres with `AutoMovieRecoveryReconstruction.reconstructModel`. Report unresolved domains in `partial` diagnostics.

## Photos

Keep photos, marks and inference on the user's device. Preserve the distinction between observations, assumptions and estimates when saving and replaying an edit. Test both the package root and the `./photo` entry.

Bundle browser workers through [the asset build](build/preparePhotoAssets.ts). Keep inference dependencies in `devDependencies` and ship source and license notices with the installed models. Serve the workers and models from the page's origin.

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/recovery test <path>` from the root. [Testing](../../.agents/skills/development/testing/SKILL.md)
