# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shake

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shake

Motion primitive for a whole-body shake. It declares neck and trunk oscillations at 3 cycles a second, 25 and 6 degrees, over the act's authored window.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The oscillation at each film time is evaluated by the compiler; no movement service does so yet.
