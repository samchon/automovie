# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.shoulderIn

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.shoulderIn

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.shoulderIn #498fc8f Opened AutoMovieMotionEquineRide.ts and prepareMovements.ts. -->

Motion primitive for shoulder-in. It states the alignment as a relation: the inside hind hoof steps behind the outside fore, without an angle.

It calls no function. The body angle that satisfies the relation on this horse is computed by the compiler, which `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
