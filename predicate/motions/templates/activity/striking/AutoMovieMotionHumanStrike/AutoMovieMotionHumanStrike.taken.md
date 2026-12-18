# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.taken

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.taken

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.taken #3c66e01 Opened the method and playBladeTaken.ts. -->

Motion template for keeping a stopped blade on the parry that took it. Paths are under `packages/motions/src/`. It returns `internal/striking-blade/playBladeTaken.ts#playBladeTaken`, which reads the parry's parameters and declares one phase until the named action ends, with the hand following a literal share between two sites of the parrying blade.

The live meeting point and the phase's length are computed by the compiler.
