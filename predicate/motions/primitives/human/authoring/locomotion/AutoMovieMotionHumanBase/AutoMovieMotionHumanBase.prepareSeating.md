# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSeating

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSeating

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSeating #174f403 Read the method, sitDown and declareSitting. -->

Motion primitive. It declares a clock and the sitting down that fills it. The phase lengths are the action's own seconds (0.9, 0.6, 0.5 and the hold, 1 when absent); a crossed leg takes a `split` of the hold that the clock evaluates. It calls `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.sitDown`, which declares the supports through `packages/motions/src/internal/base/declareSitting.ts#declareSitting`. Nothing about the body is computed here; the motion compiler schedules the clock and solves the supports in `packages/motions/src/internal/base/baseSupport.ts#baseSupport`. The result is an `IAutoMovieMotionHumanTimedOperation` of `IAutoMovieMotionHumanPartSupport`.
