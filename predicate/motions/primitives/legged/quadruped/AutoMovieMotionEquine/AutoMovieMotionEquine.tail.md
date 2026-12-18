# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tail

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tail

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.tail #29da610 Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for the tail raised, clamped or swishing. It holds an authored tail pitch, or for a swish declares a 30 degree, once-a-second sideways shake over the hold window.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The shake window is the authored hold restated; the tail's motion is computed by the compiler, which has no service for this movement yet.
