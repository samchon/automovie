# Recovery

`@automovie/recovery` turns external observations into editable model inputs. It reconstructs models from registered triangles or calibrated silhouettes, estimates cameras and sparse maps from images, and derives lengths of any subject and parameters of Human or another model from confirmed photo marks and portraits. [Choose a way](README.md#choose-a-way) tells which operation serves which input.

| Task | Skill |
| --- | --- |
| Define an observation's frame, scale or provenance, read silhouettes or portraits, or save evidence | [Measurement](.agents/skills/measurement/SKILL.md) |
| Fit cameras, lenses or shape parameters, or grow a map | [Estimation](.agents/skills/estimation/SKILL.md) |
| Observe mesh sections, approximate curves, fit metaballs or replay saved coefficients | [Reconstruction](.agents/skills/reconstruction/SKILL.md) |
| Decide what a fit may claim, hold out evidence, train a correction or compare with a source | [Qualification](.agents/skills/qualification/SKILL.md) |

Return geometry and parameters as data for the compiler SDK, which owns admission, physical properties and Human generation. When it lacks a calculation, such as a mass or a skin, add it there in general form or report it to its owner. Never make it here.

- Never tune a seed, weight or threshold until one photo or object fits. Correct the camera or shape model, or name the evidence that is missing, and check on observations the change did not use.
- Depend at runtime only on `interface` and `geometry`, with no `node:` module or `three`. Use the compiler SDK only in tests.
- Test both the package root and the `./photo` entry.

## Photos

Keep photographs, marks and inference on the end user's device. Saved documents exclude images, marks, cameras, poses, filenames, EXIF and detector data. Identify no person across photographs.

- Bundle workers and models through [the asset build](scripts/preparePhotoAssets.ts), with the source and license notices, and serve them from the page's origin. Keep inference dependencies in `devDependencies`.
- When changing the face sampler, training law or packaged coefficients, reproduce the model locally with `pnpm --filter @automovie/recovery check:face <absolute-mpfb2-checkout>`. Use a clean MPFB2 checkout at the revision that [the HM08 design](src/internal/photo-training/mpfb/HM08_BODY_DESIGN.ts) names.
