# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.twoTrack

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.twoTrack

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.twoTrack #6b93d30 Opened AutoMovieMotionEquineRide.ts and prepareMovements.ts. -->

Motion primitive for a leg-yield or half-pass window. It declares a `facing` figure whose heading is the authored angle, signed by the side travelled to.

It calls nothing. The crossing legs and track of each hoof are computed by the compiler from this figure; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
