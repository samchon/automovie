# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rest

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rest

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rest #d08f3a6 Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for resting a hind limb on its toe. It reaches that hoof 0.05 m ahead of rest and declares that it bears nothing.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. Shifting the hindquarters onto the other leg follows from the zero bearing and is the compiler's computation, not yet served.
