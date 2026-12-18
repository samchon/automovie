# packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.elevator

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.elevator

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.elevator #d9b6961 Opened AutoMovieMotionFixture.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for an elevator running its trips. For each trip it declares closing tracks for the doors at the current landing, one jerk-limited car track between the authored landing heights within the rated limits, and opening tracks at the destination, with the `shut`, `depart`, `arrive` and `open` cues.

The nested `doorsAt` filters the authored door list by landing; the current landing is the previous trip's destination. These are order and lookup over authored values. Ride times and door motion are computed by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
