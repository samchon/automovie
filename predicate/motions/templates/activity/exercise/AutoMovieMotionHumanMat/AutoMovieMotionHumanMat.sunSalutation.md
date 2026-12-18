# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.sunSalutation

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.sunSalutation

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.sunSalutation #caebe95 Read the method and matStances.salute. -->

Motion template for one sun salutation. It asks `packages/motions/src/internal/exercise-floor/matStances.ts#matStances.salute` for the entry routes and the ordered keyed stances, with the downward dog held for the authored seconds and the rise omitted when `stay`, and passes them to `AutoMovieMotionHumanTerrain.support`. The order and postures are stored; the compiler computes the flow between them.
