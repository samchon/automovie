# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.baulk

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.baulk

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.baulk #6b77978 Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for refusing to go forward. It shifts 0.02 m down and 0.12 m back, the authored brace of the act.

It calls `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shift`, a declaration builder over `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The bracing legs are solved by the compiler, which has no `leggedPose` service yet.
