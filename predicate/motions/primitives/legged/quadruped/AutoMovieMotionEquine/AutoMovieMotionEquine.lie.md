# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lie

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lie

Motion primitive for lying down with an optional roll. It declares chest keys over the hold, with a side posture at its middle when a side is given.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. Folding the legs, settling and rolling are computed by the compiler; no service reads this `leggedPose` yet.
