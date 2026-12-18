# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.face

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.face

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.face #196ab8d Opened AutoMovieMotionQuadruped.ts and prepareMovements.ts. -->

Motion primitive laying head attention over a gait or posture movement. It returns the given movement with the authored attention windows.

It calls no function. Turning the neck and head to each target is computed by the compiler from the displayed rig; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not serve `leggedPose`, and its `legged` service `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement` refuses `attention` today.
