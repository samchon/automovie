# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.cowKick

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.cowKick

Motion primitive for a hind hoof swung at the belly. It folds the named side's hind limb by the cow-kick turns of `packages/motions/src/internal/equine-posture/EQUINE_FOLDS.ts#EQUINE_FOLDS`.

It calls `packages/motions/src/internal/equine-posture/declareEquineFold.ts#declareEquineFold`, a declaration builder. The swing is computed by the compiler; `leggedPose` has no movement service yet.
