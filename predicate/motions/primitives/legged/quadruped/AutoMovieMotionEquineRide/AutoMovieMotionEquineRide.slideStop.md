# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.slideStop

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.slideStop

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.slideStop #b46a057 Opened AutoMovieMotionEquineRide.ts and prepareMovements.ts. -->

Motion primitive for a sliding stop. It declares a `slide` figure on both hind hooves with the authored window.

It calls nothing. Braking, the hooves' slide and the body's attitude are the compiler's, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands them to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
