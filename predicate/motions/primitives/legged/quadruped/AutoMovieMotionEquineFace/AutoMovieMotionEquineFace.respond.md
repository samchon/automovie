# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.respond

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.respond

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.respond #9a1d709 Opened AutoMovieMotionEquineFace.ts and declareEquineAct.ts. -->

Motion primitive for answering a blow once it is over. It is a threat with fixed phases of 0.2, 0.8 and 0.2 seconds.

It calls `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.threaten`, a declaration builder over `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The reaction's motion is the compiler's; no `leggedPose` service exists yet.
