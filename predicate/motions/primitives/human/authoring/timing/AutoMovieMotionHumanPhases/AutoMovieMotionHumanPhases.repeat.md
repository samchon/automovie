# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.repeat

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.repeat

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.repeat #5ce383f Opened both overloads, declareRepeatedHumanPhases.ts, repeatHumanPhases.ts and prepareAuthoredHumanPhaseSequenceResult.ts. -->

Motion primitive for numbered repeated legs. The one-argument form returns `IAutoMovieMotionHumanPhases.IRepeatedTiming`: `packages/motions/src/internal/phase-clock/declareRepeatedHumanPhases.ts#declareRepeatedHumanPhases` numbers each leg's names, chooses its authored hold and lists a sequence timing and its keys from the declared values alone.

The context form returns `IAutoMovieResult<IAutoMovieMotionHumanPhases.IRepeated, IAutoMovieMotionError, null>` from `packages/motions/src/internal/phase-clock/repeatHumanPhases.ts#repeatHumanPhases`. That compiler routine checks the count and hold, declares the same legs, times them with `packages/motions/src/internal/phase-clock/prepareAuthoredHumanPhaseSequenceResult.ts#prepareAuthoredHumanPhaseSequenceResult` and drops the keys that the clock does not advance. The method computes nothing.
