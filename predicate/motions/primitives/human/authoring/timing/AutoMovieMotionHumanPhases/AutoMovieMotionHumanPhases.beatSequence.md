# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beatSequence

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beatSequence

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beatSequence #4cecdc0 Opened both overloads, declareHumanBeatSequence.ts, prepareHumanBeatSequence.ts, prepareAuthoredHumanPhaseSequenceResult.ts and readHumanBeatTimes.ts. -->

Motion primitive for a lead-in before each beat and a hold after the last one. With the specification alone it returns `IAutoMovieMotionHumanPhases.IBeatSequenceTiming`: `packages/motions/src/internal/beat-clock/declareHumanBeatSequence.ts#declareHumanBeatSequence` states beat-anchored phase lengths, the lead share and the windows without reading any beat second.

With a context it returns `IAutoMovieResult<IAutoMovieMotionHumanPhases.IBeatSequence, IAutoMovieMotionError, IAutoMovieMotionHumanPhases.IBeatSequence | null>` from `packages/motions/src/internal/beat-clock/prepareHumanBeatSequence.ts#prepareHumanBeatSequence`. The compiler admits the lead, times the declared sequence with `packages/motions/src/internal/phase-clock/prepareAuthoredHumanPhaseSequenceResult.ts#prepareAuthoredHumanPhaseSequenceResult`, and on a short source reads the beats with `packages/motions/src/internal/beat-clock/readHumanBeatTimes.ts#readHumanBeatTimes` to keep the sequence over those it gives. The method computes nothing.
