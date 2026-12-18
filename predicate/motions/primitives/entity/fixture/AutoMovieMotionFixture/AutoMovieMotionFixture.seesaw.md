# packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.seesaw

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.seesaw

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.seesaw #23656f3 Opened AutoMovieMotionFixture.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a seesaw rocked between its stops. It declares one minimum-jerk track for the first drop after `settle` and one per push-off, alternating between the authored `limit` and its negative, with cues named in push order.

The alternation and negation name which authored stop each push leaves and reaches. It calls only array mapping. Beam angles over time are computed by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
