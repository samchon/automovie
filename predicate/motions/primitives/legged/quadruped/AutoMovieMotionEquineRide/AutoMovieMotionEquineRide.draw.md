# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.draw

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.draw

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.draw #747d45a Opened AutoMovieMotionEquineRide.ts, EQUINE_BEARING.ts and prepareMovements.ts. -->

Motion primitive for leaning into a load. It adds the measured bearing table and the head-and-neck links to the authored pull.

It reads `packages/motions/src/internal/equine-posture/EQUINE_BEARING.ts#EQUINE_BEARING`, one pony's measurements expressed as shares of its weight, and calls nothing. The lean for this pull is interpolated by the compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands the carrying movement to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `pull` today.
