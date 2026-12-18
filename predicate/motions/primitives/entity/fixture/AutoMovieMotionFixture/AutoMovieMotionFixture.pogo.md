# packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.pogo

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.pogo

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.pogo #f819167 Opened AutoMovieMotionFixture.ts, prepareEntityMovement.ts, prepareMovementCourse.ts and prepareMovementTravels.ts. -->

Motion primitive for a pogo stick bouncing in place. It declares a `hop` course that covers no distance and a `planted` travel that keeps the named tip on the ground.

It calls nothing. The spring compression, flight and tip travel are computed by the Motion compiler: `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse` and `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, joined by `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
