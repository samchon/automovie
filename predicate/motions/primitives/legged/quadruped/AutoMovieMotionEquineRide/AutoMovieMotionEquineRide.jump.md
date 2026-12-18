# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.jump

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.jump

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.jump #7d3d90b Opened AutoMovieMotionEquineRide.ts, EQUINE_LIMB_LINKS.ts and prepareMovements.ts. -->

Motion primitive for a jump out of the canter. It declares a `leap` figure over the authored obstacle with the studies' carpus fold, hind shortening ratio and nose-down rate.

The fold is the midpoint and the shortening the quotient of two literal measurements; neither depends on the horse or the obstacle. It reads `packages/motions/src/internal/equine-posture/EQUINE_LIMB_LINKS.ts#EQUINE_LIMB_LINKS` for the carpus links and calls nothing. The flight arc and take-off are the compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
