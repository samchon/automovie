# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.bankSlide

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.bankSlide

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.bankSlide #ce1aceb Opened AutoMovieMotionEquineRide.ts and prepareMovements.ts. -->

Motion primitive for sliding down a bank. It declares a hind slide with the hooves advanced a quarter of limb length, hocks folded, the trunk sat back and the fores stepping high.

The advance is stated as a share, so no limb length is read. It calls no function. The descent is computed by the compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
