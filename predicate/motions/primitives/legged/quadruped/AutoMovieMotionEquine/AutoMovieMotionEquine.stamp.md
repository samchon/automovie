# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stamp

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stamp

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stamp #6e63074 Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for a stamp. It lifts the named hoof to 0.12 m above its rest place, unloaded, and returns it.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The strike back onto the ground is the compiler's motion; no service reads `leggedPose` yet.
