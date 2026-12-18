# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rise

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rise

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rise #75580b8 Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for getting up from a side or the chest. It declares the side rest when a side is named, the chest posture at the middle of the window, or at its start without a side, and the stand at the end.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The rise between postures is computed by the compiler; no movement service exists for it yet.
