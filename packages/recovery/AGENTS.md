# Recovery

`@automovie/recovery` turns external observations into explicitly qualified, editable model inputs. It reconstructs supplied models from registered triangles or calibrated silhouettes, estimates cameras and sparse maps from images, and derives editable Human parameters from confirmed photo marks and optional portrait estimates, never letting an assumption or converged residual pose as measured truth. Keep contracts in `@automovie/interface` and file publication and command dispatch in the production's tool. [Package boundaries](../../.agents/skills/project/SKILL.md#packages) · [Mesh recovery](../../.agents/skills/3d-modeling/crafting/recovery.md)

| Task | Skill |
| --- | --- |
| Define an observation's frame, units, scale or provenance, read silhouettes or portraits, save evidence or keep photo inputs local | [Measurement](.agents/skills/measurement/SKILL.md) |
| Fix a gauge, seed or refine cameras, lenses or shape parameters, grow a map or weigh residuals | [Estimation](.agents/skills/estimation/SKILL.md) |
| Observe mesh sections, approximate curves, fit metaballs, own shared boundaries or replay saved coefficients | [Reconstruction](.agents/skills/reconstruction/SKILL.md) |
| Decide what a fit or replay may claim, hold out evidence, train a correction, bound sensitivity or compare with a source or photo | [Qualification](.agents/skills/qualification/SKILL.md) |

## Code

Return recovered geometry and editable parameters as data. Callers pass them to the [compiler SDK](../../.agents/skills/project/SKILL.md#compiler-ownership) for model admission, physical properties, Human generation and reuse. Keep shared numerical and geometric evaluators in `@automovie/geometry`. Depend at runtime only on `interface` and `geometry`. Use the compiler SDK only in tests. Keep `three` out of `src/`. [Algorithms](../../.agents/skills/development/convention.md#algorithms)

For curves, pass indexed triangles in millimetres to `AutoMovieRecoveryObservation.prepareInput`. Read the artifact from `observeMesh`, and reconstruct in metres with `AutoMovieRecoveryReconstruction.reconstructModel`. For rounded volumes, use `observeMetaballs` and `reconstructMetaballs` on the same namespaces. Report unresolved domains in `partial` diagnostics.

## Photos

Follow [private inputs](.agents/skills/measurement/SKILL.md#private-inputs) and [saved evidence](.agents/skills/measurement/SKILL.md#saved-evidence). Test both the package root and the `./photo` entry.

Bundle browser workers through [the asset build](build/preparePhotoAssets.ts). Keep inference dependencies in `devDependencies` and ship source and license notices with the installed models. Serve the workers and models from the page's origin.

## Face coefficient reproduction

When changing the face sampler, training law or packaged coefficients, reproduce the model locally with `pnpm --filter @automovie/recovery check:face <absolute-mpfb2-checkout>`. Use a clean MakeHuman Community MPFB2 checkout at `d9648f3257a0b9712281d466245f30d656250154` for the current model. The check compares decoded weights, validation scores and source revisions without replacing the shipped file.

## Verify

Run affected unit suites under the [local run rules](../../.agents/skills/development/testing/running.md#local-runs). [Testing](../../.agents/skills/development/testing/SKILL.md)
