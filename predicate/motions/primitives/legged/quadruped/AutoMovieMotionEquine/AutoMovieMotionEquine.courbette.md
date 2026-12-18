# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.courbette

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.courbette

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.courbette #a43807a Opened AutoMovieMotionEquine.ts, declareEquineAct.ts, turnEquineLimb.ts, EQUINE_FOLDS.ts and EQUINE_LIMB_LINKS.ts. -->

Motion primitive for the courbette. It alternates landed `rear` keys, whose rest-frame hoof places advance 0.35 m per authored leap, with airborne keys of tucked hind legs, then places all four hooves on the last landing.

The places are the act's own leap length counted by leap, and key shares are spread evenly. It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct` and `packages/motions/src/internal/equine-posture/turnEquineLimb.ts#turnEquineLimb`, which names joint turns from `packages/motions/src/internal/equine-posture/EQUINE_LIMB_LINKS.ts#EQUINE_LIMB_LINKS`; the folds are `packages/motions/src/internal/equine-posture/EQUINE_FOLDS.ts#EQUINE_FOLDS`. The leaps' motion is computed by the compiler, which serves no `leggedPose` yet.
