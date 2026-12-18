# packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.conveyor

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.conveyor

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.conveyor #cc464dc Opened AutoMovieMotionFixture.ts, CONVEYOR_RATINGS.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a running escalator or moving walkway. It declares a `band` travel on the named link with the standard's speed ratings for the fixture's kind.

It reads `packages/motions/src/internal/entity-movement/CONVEYOR_RATINGS.ts#CONVEYOR_RATINGS`, the EN 115-1 limits by incline. It does not pick a rating: matching the incline, moving treads and handrails and publishing `tread` are done by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
