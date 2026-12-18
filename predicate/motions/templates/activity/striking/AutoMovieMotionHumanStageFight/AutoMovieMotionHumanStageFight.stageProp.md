# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageProp

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageProp

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageProp #759556f Opened the method and playStageProp.ts. -->

Motion template for a screen beat with a held prop. Paths are under `packages/motions/src/`. It returns `internal/striking-actions/playStageProp.ts#playStageProp`, which reads the beat's authored row, splits its seconds by constant shares, and declares an optional step, a trunk turn, an arm course in arm lengths, an optional accent at a world point and an optional second grip.

The prop's path through the arm and the step are computed by the compiler.
