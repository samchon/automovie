# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.capriole

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.capriole

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.capriole #f41d362 Opened AutoMovieMotionEquine.ts, declareEquineAct.ts, turnEquineLimb.ts and EQUINE_FOLDS.ts. -->

Motion primitive for the capriole. It gathers down, then at mid-hold leaves no hoof planted with the fores tucked and the hinds kicked, and lands gathered.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct` and, for each limb, `packages/motions/src/internal/equine-posture/turnEquineLimb.ts#turnEquineLimb` with the folds of `packages/motions/src/internal/equine-posture/EQUINE_FOLDS.ts#EQUINE_FOLDS`. It gives no flight path; ballistics and landing are the compiler's, and no `leggedPose` service exists yet.
