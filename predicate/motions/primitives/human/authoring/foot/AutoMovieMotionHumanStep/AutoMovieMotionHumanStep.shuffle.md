# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.shuffle

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.shuffle

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.shuffle #42517eb Read the whole method. -->

Motion primitive. It declares fighting-stance footwork that keeps the feet uncrossed, as a `stepShuffle` part holding the travel, first window, follow, turns, lead change and repetition. It calls no function; which foot moves first and where each lands are the motion compiler's to solve, in `packages/motions/src/internal/step/stepShuffleResult.ts#stepShuffleResult`. The return type is `IAutoMovieMotionHumanPartStepShuffle`.
