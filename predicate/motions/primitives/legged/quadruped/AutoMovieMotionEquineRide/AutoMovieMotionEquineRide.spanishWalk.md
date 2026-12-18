# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.spanishWalk

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.spanishWalk

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.spanishWalk #b38a16b Opened AutoMovieMotionEquineRide.ts and prepareMovements.ts. -->

Motion primitive for the Spanish walk. Over the authored window it declares a straight 60 degree forward swing of each foreleg.

It calls no function. The walk's footfalls and the swung legs are computed by the compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
