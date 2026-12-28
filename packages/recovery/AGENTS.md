# Recovery

`@automovie/recovery` turns external observations into editable model inputs. It reconstructs models from registered triangles or calibrated silhouettes, estimates cameras and sparse maps from images, and derives lengths of any subject and parameters of Human or another model from confirmed photo marks and portraits. [Choose a way](README.md#choose-a-way) tells which operation serves which input.

Return geometry and parameters as data for the compiler SDK. Leave admission and physical properties to the compiler and figure generation to `@automovie/human`. If a calculation such as mass or skin construction is missing, add a general solution in the package that owns it or report it there.

| Task | Skill |
| --- | --- |
| Write or change a public function or constant, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Define an observation's frame, scale or provenance, read silhouettes or portraits, or save evidence | [Measurement](.agents/skills/measurement/SKILL.md) |
| Fit cameras, lenses or shape parameters, or grow a map | [Estimation](.agents/skills/estimation/SKILL.md) |
| Observe mesh sections, approximate curves, fit metaballs or replay saved coefficients | [Reconstruction](.agents/skills/reconstruction/SKILL.md) |
| Decide what a fit may claim, hold out evidence, train a correction or compare with a source | [Qualification](.agents/skills/qualification/SKILL.md) |

- Never tune a seed, weight or threshold until one photo or object fits. Correct the camera or shape model, or name the evidence that is missing, and check on observations the change did not use.
- Depend at runtime in `src/` only on `@automovie/interface` and `@automovie/geometry`, with no static or dynamic `node:` module or `three`. Keep offline training tools and the Node asset installer under `scripts/`, outside published runtime source, and use the compiler SDK only in tests.
- Delegate general mesh distance, winding, parallel-plane outline, tetrahedral cell cut and array numerics to `@automovie/geometry`, and take model surface owner names from the caller or an `@automovie/interface` contract instead of spelling another package's internal part names.
- Test both the package root and the `./photo` entry.

## Photos

Keep photographs, marks and inference on the end user's device. Saved documents exclude images, marks, cameras, poses, filenames, EXIF and detector data. Identify no person across photographs.

- Bundle workers and models through [the asset build](scripts/preparePhotoAssets.ts), with the source and license notices, and serve them from the page's origin. Keep inference dependencies in `devDependencies`.
- When changing the face sampler, training law or packaged coefficients, reproduce the model locally with `pnpm --filter @automovie/recovery check:face <absolute-hm08-asset-dir>`. Use a clean CC0 HM08 asset checkout matching [the HM08 design](scripts/photo-training/mpfb/HM08_BODY_DESIGN.ts).
