# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.benchPress

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.benchPress

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.benchPress #1cdc8da Read the method and the benchPress helper. -->

Motion template for the bench press. `packages/motions/src/internal/workout-planning/machine/benchPress.ts#benchPress` declares prepare, lower, chest, press and locked phases, a lying `AutoMovieMotionHumanBase.support` with both soles and the back on the bench, and an `AutoMovieMotionHumanCustody.move` of the bar between the authored lockout and chest poses, its second hand named with `AutoMovieMotionHumanDominance.other`. It returns the result of `performLayered`; the compiler solves arms, bar path and support.
