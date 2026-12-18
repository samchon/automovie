# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.length

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.length

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.length #1d53b21 Opened the method, measurePhaseLength.ts and measurePhaseOperation.ts. -->

Motion primitive for a phase length that follows a repeated stroke, in two forms. Given an operation, it returns `IAutoMovieMotionHumanOperationLength`, the pair of type `operation` and the operation, and calls nothing; the compiler's phase clock `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength` sends it to `packages/motions/src/internal/phase-clock/measurePhaseOperation.ts#measurePhaseOperation`, which asks `timeHumanOperation` how long the stroke takes this performer. Given a context and the stroke's props, it forwards to the compiler's `packages/motions/src/internal/motion-compiler/timing/timeHumanStrokes.ts#timeHumanStrokes` and returns its seconds, computing nothing itself.
