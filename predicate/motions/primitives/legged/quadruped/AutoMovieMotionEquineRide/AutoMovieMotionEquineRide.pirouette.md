# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.pirouette

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.pirouette

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.pirouette #2eceb74 Opened AutoMovieMotionEquineRide.ts and prepareMovements.ts. -->

Motion primitive for a pirouette. It declares a `facing` figure pivoting on the inside hind hoof of the turn's side.

It calls nothing. How the forehand circles the pivot along the turn leg is the compiler's computation; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
