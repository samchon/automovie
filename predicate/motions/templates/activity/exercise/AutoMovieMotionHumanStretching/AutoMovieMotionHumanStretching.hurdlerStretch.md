# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.hurdlerStretch

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.hurdlerStretch

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.hurdlerStretch #1d20c16 Read the method, floorFold and its hurdler helper. -->

Motion template for the one-leg fold. It enters `floorFold` with a named side, so the local `hurdler` shape opens the other leg by the authored angles, only the straight leg's heel and the seat bear, and a same-body contact holds the other sole against the straight thigh from `reached` to `release`, the side chosen with `AutoMovieMotionHumanDominance.other`. All values are declared shapes and contacts; the compiler solves them.
