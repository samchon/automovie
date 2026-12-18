# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.sidePlank

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.sidePlank

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.sidePlank #d1bfaf5 Read the method, the planned helper and matStances.side. -->

Motion template for a held side plank. The work is `matStances.side`, which declares three stances: a quarter turn onto the bearing hand with stacked feet, a still hold of the authored seconds, and the return to both palms. `planned` enters the front support, leaves by the bearing side unless `stay`, and calls `AutoMovieMotionHumanTerrain.support`; the compiler computes the turn and the balance.
