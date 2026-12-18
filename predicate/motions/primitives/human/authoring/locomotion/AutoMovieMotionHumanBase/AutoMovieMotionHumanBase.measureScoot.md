# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureScoot

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureScoot

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureScoot #c319931 Read the whole method. -->

Motion primitive declaring how long a seat shift lasts by pointing at the `scoot` operation and any bounding events. It evaluates nothing; the motion compiler supplies the duration in `packages/motions/src/internal/motion-compiler/timing/timeHumanScoot.ts#timeHumanScoot`; the value is an `IAutoMovieMotionHumanOperationLength`.
