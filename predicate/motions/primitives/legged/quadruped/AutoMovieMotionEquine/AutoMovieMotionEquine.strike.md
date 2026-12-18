# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.strike

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.strike

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.strike #1b698e2 Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for striking at another horse. It holds a 30 degree rear with one forehoof reaching the authored world point.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. Whether the hoof can reach the point and how the leg gets there are the compiler's judgements; no service reads `leggedPose` yet.
