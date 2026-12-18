# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanDrill.ts#AutoMovieMotionHumanDrill.drill

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanDrill.ts#AutoMovieMotionHumanDrill.drill

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanDrill.ts#AutoMovieMotionHumanDrill.drill #c61b2fd Read the method, DRILL_ROWS and repeatStance. -->

Motion template for a drill row. It reads the row from `packages/motions/src/internal/exercise-drill/DRILL_ROWS.ts#DRILL_ROWS` (provisional angles and seconds) and calls `packages/motions/src/internal/workout-planning/repeatStance.ts#repeatStance`, mirrored for a left side. That declares the numbered repetitions and a `support` over the row's bearing feet, composed by `performLayered`; the compiler solves balance and postures.
