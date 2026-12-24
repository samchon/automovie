# Recovery

`@automovie/recovery` turns external observations into explicitly qualified, editable model inputs. It reconstructs supplied models from registered triangles or calibrated silhouettes, estimates cameras and sparse maps from images, and derives editable Human parameters from confirmed photo marks and optional portrait estimates. File publication and command dispatch belong to the production's tool. Follow the [mesh recovery](../../.agents/skills/3d-modeling/crafting/recovery.md) rules.

| Task | Skill |
| --- | --- |
| Define an observation's frame, units, scale or provenance, read silhouettes or portraits, save evidence or keep photo inputs local | [Measurement](.agents/skills/measurement/SKILL.md) |
| Fix a gauge, seed or refine cameras, lenses or shape parameters, grow a map or weigh residuals | [Estimation](.agents/skills/estimation/SKILL.md) |
| Observe mesh sections, approximate curves, fit metaballs, own shared boundaries or replay saved coefficients | [Reconstruction](.agents/skills/reconstruction/SKILL.md) |
| Decide what a fit or replay may claim, hold out evidence, train a correction, bound sensitivity or compare with a source or photo | [Qualification](.agents/skills/qualification/SKILL.md) |

## Code

Return recovered geometry and editable parameters as data. Callers pass them to the compiler SDK for model admission, physical properties, Human generation and reuse. When the compiler lacks something, add it there in general form or report it to its owner. Never make a substitute, a copy or a workaround here, not even for a time. Depend at runtime only on `interface` and `geometry`, with no `node:` module or `three`. Use the compiler SDK only in tests.

## Photos

Bundle browser workers through [the asset build](scripts/preparePhotoAssets.ts). Keep inference dependencies in `devDependencies` and ship source and license notices with the installed models. Serve the workers and models from the page's origin.

## Face coefficient reproduction

When changing the face sampler, training law or packaged coefficients, reproduce the model locally with `pnpm --filter @automovie/recovery check:face <absolute-mpfb2-checkout>`. Use a clean MPFB2 checkout at the revision that [the HM08 design](src/internal/photo-training/mpfb/HM08_BODY_DESIGN.ts) names.

## Verify

Test both the package root and the `./photo` entry.
