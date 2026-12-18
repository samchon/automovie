# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.breathe

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.breathe

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.breathe #a7bbad3 Opened AutoMovieMotionEquineRide.ts and prepareMovements.ts. -->

Motion primitive for a horse's breathing data. It returns a breath declaration with resting and stride-coupled rates, depths, nostril flare and the given efforts.

It calls nothing. Recovery after the efforts and the breath at each instant are compiler work; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands the carrying movement to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `breath` today.
