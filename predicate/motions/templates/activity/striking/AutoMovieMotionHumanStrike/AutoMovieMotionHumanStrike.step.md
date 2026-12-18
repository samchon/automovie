# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.step

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.step

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.step #e4f3434 Opened the method and playStep.ts. -->

Motion template for stepping, turning or changing lead in the fighting stance. Paths are under `packages/motions/src/`. It returns `internal/striking-actions/playStep.ts#playStep`, which declares a shuffle with the authored turn divided over the authored count, default-period phase shares and a guard hold on each free hand. That division is of the action's own numbers.

The foot order, the step's length and the stance are computed by the compiler.
