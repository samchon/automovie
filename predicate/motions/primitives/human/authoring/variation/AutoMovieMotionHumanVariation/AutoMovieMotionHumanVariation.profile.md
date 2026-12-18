# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.profile

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.profile

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.profile #7bf07c2 Opened the method and prepareHumanVariationProfile.ts. -->

Motion primitive for a measured body type's gait and proportions. It returns `IAutoMovieResult<IAutoMovieMotionHumanVariationProfiled, IAutoMovieMotionError, null>` by handing the context's body and the cohort to `packages/motions/src/internal/seeded-variation/prepareHumanVariationProfile.ts#prepareHumanVariationProfile`, the compiler's variation kernel, which picks the cited cohort row and binds its step, cadence and width to the performer's rig. The primitive computes nothing.
