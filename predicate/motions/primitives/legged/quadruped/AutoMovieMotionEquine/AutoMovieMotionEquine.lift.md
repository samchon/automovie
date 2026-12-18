# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lift

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lift

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.lift #d7daafb Opened AutoMovieMotionEquine.ts, declareEquineFold.ts, declareEquineAct.ts, turnEquineLimb.ts and EQUINE_FOLDS.ts. -->

Motion primitive for holding a hoof up for a handler. It picks the authored fore or hind fold by the limb named.

It calls `packages/motions/src/internal/equine-posture/declareEquineFold.ts#declareEquineFold`, which plants the other three limbs, names the joint turns through `packages/motions/src/internal/equine-posture/turnEquineLimb.ts#turnEquineLimb` and keys them with `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The folds are data in `packages/motions/src/internal/equine-posture/EQUINE_FOLDS.ts#EQUINE_FOLDS`. The weight shift is the compiler's, not yet served.
