# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.mountainClimber

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.mountainClimber

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanMat.ts#AutoMovieMotionHumanMat.mountainClimber #d10cb26 Read the method, the set helper and the mountainClimber row. -->

Motion template for mountain climbers. It passes the `mountainClimber` row of `MAT_ROWS` to `set`: in each repetition the left and then the right foot is freed and its knee driven for 0.4 s and returned for 0.4 s. The stances are declared for `AutoMovieMotionHumanTerrain.support`; the compiler moves the body between them.
