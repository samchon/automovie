# packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.swing

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.swing

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.swing #639b700 Opened AutoMovieMotionFixture.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a pumped playground swing. It declares a `swing` travel on the hanger with the authored pendulum settings and the fixed 59 degree amplitude limit of the pumping law.

It calls no function. Amplitudes per half swing, periods and the `turn<k>` cues are computed by the Motion compiler, `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, called by `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
