# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.scramble

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.scramble

Motion primitive for scrambling up a bank in bounds. It declares a `bound` figure with the authored bound length, hoof lifts and hock fold.

It calls nothing. Bound timing, footholds on the face and trunk motion are compiler work that `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
