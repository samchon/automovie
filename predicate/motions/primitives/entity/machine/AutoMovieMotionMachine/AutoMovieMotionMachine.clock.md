# packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.clock

## @evidence ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.clock

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.clock #42c164a Opened AutoMovieMotionMachine.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a clock stepped at its first gear. It returns an `IAutoMovieMotionMovementEntity` with one minimum-jerk `track` per authored tick on the motor link, each finishing with the cue `tick<k>` named by its order.

It calls only array mapping. The step motion and the gear relations are computed by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, reached from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
