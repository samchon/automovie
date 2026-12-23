# Recovery

`@automovie/recovery` turns external observations into explicitly qualified, editable model inputs. It reconstructs supplied models from registered triangles or calibrated silhouettes, estimates cameras and sparse maps from images, and derives editable Human parameters from confirmed photo marks and optional portrait estimates. Keep contracts in `@automovie/interface` and file publication and command dispatch in the production's tool. Follow the [package boundaries](../../.agents/skills/project/SKILL.md#packages) and [mesh recovery](../../.agents/skills/3d-modeling/crafting/recovery.md) rules.

| Task | Skill |
| --- | --- |
| Define an observation's frame, units, scale or provenance, read silhouettes or portraits, save evidence or keep photo inputs local | [Measurement](.agents/skills/measurement/SKILL.md) |
| Fix a gauge, seed or refine cameras, lenses or shape parameters, grow a map or weigh residuals | [Estimation](.agents/skills/estimation/SKILL.md) |
| Observe mesh sections, approximate curves, fit metaballs, own shared boundaries or replay saved coefficients | [Reconstruction](.agents/skills/reconstruction/SKILL.md) |
| Decide what a fit or replay may claim, hold out evidence, bound sensitivity or compare with a source or photo | [Qualification](.agents/skills/qualification/SKILL.md) |

## Code

Return recovered geometry and editable parameters as data. Callers pass them to the [compiler SDK](../../.agents/skills/project/SKILL.md#compiler-ownership) for model admission, physical properties, Human generation and reuse. Depend at runtime only on `interface` and `geometry`. Use the compiler SDK only in tests. Keep `three` out of `src/`. Follow the [algorithm rules](../../.agents/skills/development/convention.md#algorithms).

## Photos

Bundle browser workers through [the asset build](scripts/preparePhotoAssets.ts). Keep inference dependencies in `devDependencies` and ship source and license notices with the installed models. Serve the workers and models from the page's origin.

## Verify

Test both the package root and the `./photo` entry under [testing](../../.agents/skills/development/testing/SKILL.md).
