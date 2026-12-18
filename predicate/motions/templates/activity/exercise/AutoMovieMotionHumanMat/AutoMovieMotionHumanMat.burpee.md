# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.burpee

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.burpee

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.burpee #7d54c43 Read the method, the burpee helper, its flatHanded function, footPlaces and HumanHandShape. -->

Motion template for burpees. `packages/motions/src/internal/exercise-floor/burpee.ts#burpee` declares ten authored phases per repetition and one `AutoMovieMotionHumanBase.support` with windows for the balls of the feet (`footPlaces`), palms, toes and sternum at the authored stations, a flight per jump and the authored postures as keys, their hands laid flat with `packages/motions/src/internal/hand-kinematics/presets/HumanHandShape.ts#HumanHandShape`. The action decides at the last landing and goes through `performLayered`; the compiler computes the body and the jump.
