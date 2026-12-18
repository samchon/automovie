# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.shake

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.shake

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.shake #d33adf2 Opened AutoMovieMotionQuadruped.ts and prepareMovements.ts. -->

Motion primitive for rolling links in a standing shake. It declares two stand keys spanning the authored window and passes the window as the one shake.

It calls no function. The oscillation of each link is computed by the compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no case for `leggedPose` yet.
