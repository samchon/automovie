# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.sequenceResult

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.sequenceResult

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.sequenceResult #5874335 Opened both overloads, prepareAuthoredHumanPhaseSequenceResult.ts, readMotionManner.ts, preparePhaseTiming.ts, motionClockSequence.ts, motionMannerTimeResult.ts, prepareHumanPhaseAliases.ts, readAuthoredHumanPhases.ts and resolveHumanCompositionTiming.ts. -->

Motion primitive for named phases in order. Given only the phases it returns `{ type: "sequence", props }`, an `IAutoMovieMotionHumanSequenceTiming` that states the names, lengths, manner and aliases and calls nothing.

Given a context as well it returns `IAutoMovieResult<IAutoMovieMotionHumanPhases, IAutoMovieMotionError, null>` from `packages/motions/src/internal/phase-clock/prepareAuthoredHumanPhaseSequenceResult.ts#prepareAuthoredHumanPhaseSequenceResult`, the compiler's sequence timing that `packages/motions/src/internal/motion-compiler/composition/resolveHumanCompositionTiming.ts#resolveHumanCompositionTiming` also runs for a declared composition. The method computes nothing.

The compiler checks the phase names, reads the manner in `packages/motions/src/internal/phase-clock/readMotionManner.ts#readMotionManner`, places the lengths with `packages/motions/src/internal/phase-clock/preparePhaseTiming.ts#preparePhaseTiming`, lays them end to end in `packages/motions/src/internal/phase-clock/motionClockSequence.ts#motionClockSequence`, scales them in `packages/motions/src/internal/phase-clock/motionMannerTimeResult.ts#motionMannerTimeResult`, adds names through `packages/motions/src/internal/phase-clock/prepareHumanPhaseAliases.ts#prepareHumanPhaseAliases` and returns `packages/motions/src/internal/phase-clock/readAuthoredHumanPhases.ts#readAuthoredHumanPhases`.
