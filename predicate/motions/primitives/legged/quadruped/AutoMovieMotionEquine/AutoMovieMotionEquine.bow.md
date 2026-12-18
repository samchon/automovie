# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.bow

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.bow

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.bow #e8a0391 Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for a bow. It declares a `kneel` in which the named foreleg's hoof reaches the authored distance ahead of its rest place.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The kneeling joints and the reach are solved by the compiler; no movement service takes `leggedPose` yet.
