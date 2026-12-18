# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stepAside

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stepAside

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stepAside #ab92d60 Opened AutoMovieMotionEquine.ts, declareEquineSteps.ts and EQUINE_LIMB_LINKS.ts. -->

Motion primitive for stepping sideways hoof by hoof. It orders near fore, near hind, far fore and far hind, each landing the authored width to the named side.

It calls `packages/motions/src/internal/equine-posture/declareEquineSteps.ts#declareEquineSteps`, which builds the stepping keys, adding an 0.08 m authored hoof lift and planting the other hooves read from `packages/motions/src/internal/equine-posture/EQUINE_LIMB_LINKS.ts#EQUINE_LIMB_LINKS`. The limb and body motion are the compiler's; it serves no `leggedPose` yet.
