# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.follow

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.follow

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.follow #ece5ffd Opened AutoMovieMotionEquineRide.ts and prepareMovements.ts. -->

Motion primitive for a foal at heel. It declares a `legged` movement kept `beside` the mare at the authored distance out, signed by side, and back.

It calls no function. The foal's path, gait choice and footfalls from the mare's motion are the compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses a place beside a leader today.
