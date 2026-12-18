# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.partition

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.partition

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.partition #0da4b40 Opened the method and partitionHumanPhaseDuration.ts. -->

Motion primitive arithmetic over an action's own data: returns a tuple of numbers, the given duration times each authored share. It calls only `packages/motions/src/internal/phase-clock/partitionHumanPhaseDuration.ts#partitionHumanPhaseDuration`, which maps that product over the shares. Neither reads the body, the scene or a neighbouring action, so the tuple changes only when the arguments do and no compiler operation is replaced.
