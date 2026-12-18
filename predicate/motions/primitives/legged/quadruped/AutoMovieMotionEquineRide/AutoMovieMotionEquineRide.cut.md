# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.cut

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.cut

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.cut #ed84639 Opened AutoMovieMotionEquineRide.ts and prepareMovements.ts. -->

Motion primitive for cutting a cow. It declares a world-frame `beside` trajectory to the cow with the authored offset and delay, turning about the hind hooves with the head leading, and attention on the cow.

It calls nothing. Answering each stop and turn of the cow is computed by the compiler from its motion; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses a place beside a leader and `attention` today.
