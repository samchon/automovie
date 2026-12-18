# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.jaw

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.jaw

Motion primitive for chewing, holding the jaw open or yawning. It picks the action's jaw angle and, for chewing, adds a shake at the cited rate, written as 47.1 per minute in seconds, across the hold.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The jaw's motion is evaluated by the compiler, which serves no `leggedPose` yet.
