# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.fly

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.fly

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.fly #7eea461 Read the whole method. -->

Motion primitive. It declares a flight on a route given in world metres, with window and landing, as a `fly` part. The route is passed on unchanged and nothing is called; the motion compiler moves the body along it in `packages/motions/src/internal/base/baseFly.ts#baseFly`, given the `IAutoMovieMotionHumanPartFly`.
