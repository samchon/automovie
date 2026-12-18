# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.scoot

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.scoot

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.scoot #d13b503 Read the whole method. -->

Motion primitive. It declares a shift along a fixed seat over planted feet by the given distance and side, as a `scoot` part. Nothing is called. How the pelvis and legs travel is solved by `packages/motions/src/internal/base/baseScoot.ts#baseScoot` from the `IAutoMovieMotionHumanPartScoot`, which it admits only on a stationary seat entered seated.
