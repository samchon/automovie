# packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.turntable

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.turntable

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.turntable #4ce85cd Opened AutoMovieMotionFixture.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a turntable pushed and left to coast. It declares one track on the spindle that follows the authored push profile until `release`.

It calls nothing. The speed at release and the coasting after it are computed by the Motion compiler in `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
