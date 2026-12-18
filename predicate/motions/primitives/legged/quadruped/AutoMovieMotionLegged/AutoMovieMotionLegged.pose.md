# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.pose

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.pose

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.pose #b0ffd94 Opened AutoMovieMotionLegged.ts and prepareMovements.ts. -->

Motion primitive for keyed postures over planted feet. It tags the authored keys, turns, reaches and shakes `leggedPose`.

It calls no function. Blending between postures and solving the planted limbs are the compiler's, whose `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `leggedPose` service yet.
