# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureRise

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureRise

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureRise #879b90f Read the whole method. -->

Motion primitive declaring a clock length from a `standUp` operation and optional bounding events. It builds the reference and returns it; the motion compiler computes the seconds with `packages/motions/src/internal/motion-compiler/timing/timeHumanRise.ts#timeHumanRise`. The reference is an `IAutoMovieMotionHumanOperationLength`.
