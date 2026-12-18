# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beats

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beats

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.beats #d0d47c9 Opened the method, prepareHumanBeatClock.ts and readHumanBeatTimes.ts. -->

Motion primitive entry to the compiler's beat clock. It returns `IAutoMovieResult<IAutoMovieMotionHumanPhasesBeats, IAutoMovieMotionError, IAutoMovieMotionHumanPhasesBeats | null>` from `packages/motions/src/internal/beat-clock/prepareHumanBeatClock.ts#prepareHumanBeatClock` and computes nothing itself.

The clock validates count, meter and accents and reads the beat seconds with `packages/motions/src/internal/beat-clock/readHumanBeatTimes.ts#readHumanBeatTimes`: a tempo's closed form, or the cue track of the action context, optionally evened between its first and last cue. The phase timing compiler reads beat-anchored lengths through that same reader, so a change to the cue track is read by the compiler, not held in the primitive.
