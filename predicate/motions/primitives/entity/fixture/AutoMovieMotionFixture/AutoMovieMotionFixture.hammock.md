# packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.hammock

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.hammock

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.hammock #e524e7e Opened AutoMovieMotionFixture.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a loaded hammock swaying without being pumped. It declares a swing with no pumped half swings and no increment.

It calls `packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.swing`, the declaration builder. The damped sway is computed by the Motion compiler in `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
