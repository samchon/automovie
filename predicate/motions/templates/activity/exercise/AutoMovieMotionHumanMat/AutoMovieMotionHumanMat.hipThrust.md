# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.hipThrust

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.hipThrust

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.hipThrust #4f8358d Read the method, the hipThrust helper and matStances.repeat. -->

Motion template for hip thrusts at a bench. `packages/motions/src/internal/exercise-floor/hipThrust.ts#hipThrust` declares stances for lowering onto the edge, repeated thrust and lower moves through `packages/motions/src/internal/exercise-floor/matStances.ts#matStances.repeat`, and standing up, in one `AutoMovieMotionHumanBase.support`. The single phase lasts as long as that operation, which `performLayered` composes. The compiler has no duration law for a `support` operation yet, so this timing is refused until it exists.
