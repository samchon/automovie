# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.lie

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.lie

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.lie #c04a0c1 Opened AutoMovieMotionQuadruped.ts and prepareMovements.ts. -->

Motion primitive for lying down, optionally rolling, and rising. It declares `leggedPose` keys that stop at stand, chest rest, the rolled posture and stand again, at the authored seconds.

It calls nothing. The keys name postures, not joint values; the pose between them is computed by the compiler, which `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not yet serve for `leggedPose`.
