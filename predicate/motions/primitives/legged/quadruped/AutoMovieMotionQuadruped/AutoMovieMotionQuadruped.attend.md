# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.attend

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.attend

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionQuadruped.ts#AutoMovieMotionQuadruped.attend #e9c1f25 Opened AutoMovieMotionQuadruped.ts and prepareMovements.ts. -->

Motion primitive for an animal turning its head on cue and optionally sitting. It declares stand keys until the cue, the authored turns at `focused`, and a seated key when asked.

It calls nothing; the angles are the author's. Interpolating the turn and settling into the sit is compiler work, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `leggedPose` today.
