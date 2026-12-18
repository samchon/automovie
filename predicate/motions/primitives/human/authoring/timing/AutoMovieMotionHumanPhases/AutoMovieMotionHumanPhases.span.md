# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.span

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.span

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.span #f0a6e27 Opened the method and readHumanPhaseSpan.ts. -->

Playback reader over a clock the motion compiler already produced. It returns the number of seconds between two named instants by calling `packages/motions/src/internal/phase-clock/readHumanPhaseSpan.ts#readHumanPhaseSpan`, which subtracts two reads of `phases.time`. It places no phase and solves nothing; when the body or scene changes, the compiler builds a new clock and this reader reads that one.
