# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.slip

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.slip

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.slip #fe30d27 Read the method, Base.slide and Base.glide. -->

Motion primitive. It declares sliding down an incline on both soles. It calls `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.slide` with `part` set to `soles`, which wraps the plane, friction coefficient and window in a body support through `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.glide`. The friction and gravity motion is never evaluated here; it is the motion compiler's, in `packages/motions/src/internal/base/baseGlide.ts#baseGlide`, which receives the `IAutoMovieMotionHumanPartGlide`.
