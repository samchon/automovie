# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kneel

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kneel

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kneel #3e3c049 Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for kneeling on both carpi. It holds the named `kneel` posture across the authored hold.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. What a kneel is on this horse's rig is computed by the compiler, which has no `leggedPose` service yet.
