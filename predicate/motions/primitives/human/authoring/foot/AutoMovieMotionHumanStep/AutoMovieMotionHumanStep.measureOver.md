# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureOver

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureOver

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureOver #7ccfc3d Read the whole method. -->

Motion primitive declaring a clock length. It returns an `IAutoMovieMotionHumanOperationLength` that names a `stepOver` operation and, optionally, the two events bounding the phase. It performs no timing itself and calls nothing: the motion compiler takes the phase's seconds from that operation when it schedules it: `packages/motions/src/internal/motion-compiler/timing/timeHumanOperation.ts#timeHumanOperation` routes `stepOver` to `timeHumanStepOver`.
