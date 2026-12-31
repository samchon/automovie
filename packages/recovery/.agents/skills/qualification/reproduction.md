# Reproduce the face model

During verification after changing the face sampler, training law or packaged coefficients, reproduce the model locally.

Use a clean CC0 HM08 asset checkout matching the [HM08 design](../../../scripts/photo-training/mpfb/HM08_BODY_DESIGN.ts). Supply its absolute path to `pnpm --filter @automovie/recovery check:face <absolute-hm08-asset-dir>`.
