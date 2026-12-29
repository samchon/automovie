---
name: integration
description: Connects recovered inputs to the compiler and keeps photo processing on the user's device.
---

# Recovery integration

[Choose the operation](../../../README.md#choose-a-way) by the evidence available.

- Reconstruct models from registered triangles or calibrated silhouettes.
- Estimate cameras and sparse maps from images.
- Derive lengths for any subject and parameters for Human or another model from confirmed photo marks and portraits.

Return geometry and parameters as data to the compiler SDK. Leave admission and physical properties to the compiler and figure generation to `@automovie/human`. Add missing calculations at their owner in general form or report them there.

## Runtime

- Delegate mesh distance, winding, parallel-plane outlines, tetrahedral cell cuts and array numerics to `@automovie/geometry`.
- Take surface owner names from the caller or an `@automovie/interface` contract. Never copy another package's internal part names.
- Depend at runtime in `src/` only on `@automovie/geometry` and `@automovie/interface`. Never import `node:` modules or `three`, even dynamically. Use the compiler SDK only in tests.
- Skip refinement and decoding for refused or unrequested work. Return usable results on cancellation. Report damaged inputs, assumptions, omissions and undecided fits.
- Prepare reusable assets, coefficients, indexes and charts once per distinct input in caller-held sessions. Include asset name, byte length and digest in the key. Verify that unchanged reads require no decoding and changed inputs invalidate dependent results. Release sessions and buffers even on cancellation.
- Test both the package root and `./photo` across unrelated shapes, scales, poses, axes, refusals and undecided cases.

## Photo privacy

Keep photos, marks and inference on the end user's device. Never identify a person across photos. Exclude images, marks, cameras, poses, filenames, EXIF and detector data from [saved documents](../measurement/SKILL.md#saved-evidence).

## Photo assets

Keep offline training tools and the Node asset installer in `scripts/`, outside published runtime source. Keep inference dependencies in `devDependencies`. Bundle workers and models through the [asset build](../../../scripts/preparePhotoAssets.ts) with source and license notices. Serve them from the page's origin.
