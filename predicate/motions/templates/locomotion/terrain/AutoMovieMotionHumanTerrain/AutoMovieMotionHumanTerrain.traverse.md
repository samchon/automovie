# packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.traverse

## @evidence ../../../../../../packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.traverse

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.traverse #f566325 Read the method and performTraverse. -->

Motion template. It composes authored footfalls on uneven ground as a `footwork` part, one phase per step and a final `arrived` hold. `packages/motions/src/internal/terrain/performTraverse.ts#performTraverse` calls `AutoMovieMotionHumanBase.footwork`, names each landing instant and marks `forefoot` on a swing that follows the other foot, from the order of the authored sides. The compiler's `footwork` service computes every swing.
