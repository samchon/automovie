# Recovery

`@automovie/recovery` turns external observations into explicitly qualified, editable model inputs. It reconstructs supplied models from registered triangles or calibrated silhouettes, estimates cameras and sparse maps from images, and derives editable Human parameters from confirmed photo marks and optional portrait estimates, never letting an assumption or converged residual pose as measured truth. Keep contracts in `@automovie/interface` and file publication and command dispatch in the production's tool. [Package boundaries](../../.agents/skills/project/SKILL.md#packages) · [Mesh recovery](../../.agents/skills/3d-modeling/crafting/recovery.md)

| Task | Skill |
| --- | --- |
| Define an observation's frame, units, scale or provenance, read silhouettes or portraits, save evidence or keep photo inputs local | [Measurement](.agents/skills/measurement/SKILL.md) |
| Fix a gauge, seed or refine cameras, lenses or shape parameters, grow a map or weigh residuals | [Estimation](.agents/skills/estimation/SKILL.md) |
| Observe mesh sections, approximate curves, fit metaballs, own shared boundaries or replay saved coefficients | [Reconstruction](.agents/skills/reconstruction/SKILL.md) |
| Decide what a fit or replay may claim, hold out evidence, train a correction, bound sensitivity or compare with a source or photo | [Qualification](.agents/skills/qualification/SKILL.md) |

## Code

Pass recovered geometry and editable parameters to the compiler as inputs. Use the [compiler SDK](../../.agents/skills/project/SKILL.md#compiler-ownership) for model admission, physical properties, Human generation and reuse. Keep shared numerical and geometric evaluators in the compiler. Depend at runtime only on `interface` and the compiler packages whose public services recovery uses. Keep `three` out of `src/`. [Algorithms](../../.agents/skills/development/convention.md#algorithms)

For curves, pass indexed triangles in millimetres to `AutoMovieRecoveryObservation.prepareInput`. Read the artifact from `observeMesh`, and reconstruct in metres with `AutoMovieRecoveryReconstruction.reconstructModel`. For rounded volumes, use `observeMetaballs` and `reconstructMetaballs` on the same namespaces. Report unresolved domains in `partial` diagnostics.

## Photos

Keep photos, marks and inference on the user's device. Preserve the distinction between observations, assumptions and estimates when saving and replaying an edit. Test both the package root and the `./photo` entry.

Bundle browser workers through [the asset build](build/preparePhotoAssets.ts). Keep inference dependencies in `devDependencies` and ship source and license notices with the installed models. Serve the workers and models from the page's origin.

## Face coefficient reproduction

When changing the face sampler, training law or packaged coefficients, reproduce the model locally with `pnpm --filter @automovie/recovery check:face <absolute-mpfb2-checkout>`. Use a clean MakeHuman Community MPFB2 checkout at `d9648f3257a0b9712281d466245f30d656250154` for the current model. The check compares decoded weights, validation scores and source revisions without replacing the shipped file.

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/recovery test <path>` from the root. [Testing](../../.agents/skills/development/testing/SKILL.md)
