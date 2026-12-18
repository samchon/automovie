# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.stretch

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.stretch

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.stretch #7dbb998 Read the method, standingStretch, STRETCH_POSES, footPlaces and standingWorkoutArms. -->

Motion template for standing stretches and yoga poses. `packages/motions/src/internal/stretching/standingStretch.ts#standingStretch` reads the pose declaration from `packages/motions/src/internal/stretching/STRETCH_POSES.ts#STRETCH_POSES` (joint-range shares and same-body contacts) and chooses a planted, one-leg or split phrase. It declares a balanced `AutoMovieMotionHumanBase.support` with `footPlaces`, closes the hand on the ankle with `AutoMovieMotionHumanHand.close` for the quadriceps pose, names the other side with `AutoMovieMotionHumanDominance.other`, uses `standingWorkoutArms` for the stood arms and states cuts with `defineHumanCuts`. Lengths are configurable defaults; the compiler solves balance, ranges and contacts.
