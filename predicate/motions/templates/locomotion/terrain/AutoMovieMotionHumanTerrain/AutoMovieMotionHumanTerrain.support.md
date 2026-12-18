# packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.support

## @evidence ../../../../../../packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.support

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.support #9d7234b Read the method and performStances. -->

Motion template. It composes a sequence of bearing stances on a surface. `packages/motions/src/internal/terrain/performStances.ts#performStances` declares `AutoMovieMotionHumanBase.support` and times the single phase from that operation, so the compiler's `timeHumanStances` sets how long it lasts and `baseSupport` computes the transfers.
