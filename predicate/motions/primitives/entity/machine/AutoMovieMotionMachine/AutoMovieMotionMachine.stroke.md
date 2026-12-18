# packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.stroke

## @evidence ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.stroke

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.stroke #a50b6d8 Opened AutoMovieMotionMachine.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a motor joint moving between two stops. It returns an `IAutoMovieMotionMovementEntity` standing at its placement with one `track` travel whose profile is the authored stroke tagged `jerk-limited`, publishing `depart` and `arrive` when asked.

It calls no function. The profile over time and the coupled followers are computed by the Motion compiler, `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
