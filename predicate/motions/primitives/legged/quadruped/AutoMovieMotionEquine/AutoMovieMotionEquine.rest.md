# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rest

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rest

Motion primitive for resting a hind limb on its toe. It reaches that hoof 0.05 m ahead of rest and declares that it bears nothing.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. Shifting the hindquarters onto the other leg follows from the zero bearing and is the compiler's computation, not yet served.
