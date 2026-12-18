# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.hop #c49866c Opened AutoMovieMotionEquine.ts, declareEquineSteps.ts and EQUINE_LIMB_LINKS.ts. -->

Motion primitive for hopping in a fore hobble. Each hop lands the fores together with a 6 degree trunk pitch, then each hind, at the authored hop length counted by hop.

The places are the act's own stride repeated. It calls `packages/motions/src/internal/equine-posture/declareEquineSteps.ts#declareEquineSteps`, a declaration builder using `packages/motions/src/internal/equine-posture/EQUINE_LIMB_LINKS.ts#EQUINE_LIMB_LINKS` for the planted limbs. The hops are computed by the compiler, which has no `leggedPose` service yet.
