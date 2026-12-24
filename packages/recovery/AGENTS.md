# Recovery

`@automovie/recovery` turns external observations into qualified, editable model inputs. It reconstructs supplied models from registered triangles or calibrated silhouettes, estimates cameras and sparse maps from images, and derives editable Human parameters from confirmed photo marks and optional portrait estimates. File publication and command dispatch belong to the production's tool. Follow the [mesh recovery](../../.agents/skills/3d-modeling/crafting/lofting.md#recovery-from-a-mesh) rules.

| Task | Skill |
| --- | --- |
| Define an observation's frame, scale or provenance, read silhouettes or portraits, or save evidence | [Measurement](.agents/skills/measurement/SKILL.md) |
| Fit cameras, lenses or shape parameters, or grow a map | [Estimation](.agents/skills/estimation/SKILL.md) |
| Observe mesh sections, approximate curves, fit metaballs or replay saved coefficients | [Reconstruction](.agents/skills/reconstruction/SKILL.md) |
| Decide what a fit may claim, hold out evidence, train a correction or compare with a source | [Qualification](.agents/skills/qualification/SKILL.md) |

## Code

Return recovered geometry and editable parameters as data for the compiler SDK, which owns admission, physical properties and Human generation. When the compiler lacks a calculation, add it there in general form or report it to its owner. Never make it here. Depend at runtime only on `interface` and `geometry`, with no `node:` module or `three`. Use the compiler SDK only in tests.

## Photos

Keep photographs, marks and inference on the end user's device. Saved documents exclude images, marks, cameras, poses, filenames, EXIF and detector data. Identify no person across photographs.

Bundle workers and models through [the asset build](scripts/preparePhotoAssets.ts), and distribute the source and licence notices with the installed models. Serve both from the page's origin. Keep inference dependencies in `devDependencies`.

Test both the package root and the `./photo` entry.

When changing the face sampler, training law or packaged coefficients, reproduce the model locally with `pnpm --filter @automovie/recovery check:face <absolute-mpfb2-checkout>`. Use a clean MPFB2 checkout at the revision that [the HM08 design](src/internal/photo-training/mpfb/HM08_BODY_DESIGN.ts) names.
