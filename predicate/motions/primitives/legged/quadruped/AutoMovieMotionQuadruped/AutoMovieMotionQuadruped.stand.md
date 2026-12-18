# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.stand

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.stand

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.stand #f7250ef Opened AutoMovieMotionQuadruped.ts and prepareMovements.ts. -->

Motion primitive for rising from a sit. It reverses the sit's two keys, reusing the authored seated turns for the first.

It calls no function. The rise itself is computed by the compiler, which `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not yet serve for this movement type.
