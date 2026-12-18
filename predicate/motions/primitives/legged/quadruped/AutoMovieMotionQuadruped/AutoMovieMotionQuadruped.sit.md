# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.sit

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.sit

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.sit #17964dd Opened AutoMovieMotionQuadruped.ts and prepareMovements.ts. -->

Motion primitive for sitting down from a square stand. It declares two keys, `stand` at the start and `sit` with the authored turns at the end.

It calls nothing. Lowering the haunches over the planted feet is computed by the compiler, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `leggedPose` case yet.
