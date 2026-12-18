# packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.pickAndPlace

## @evidence ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.pickAndPlace

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.pickAndPlace #6c9ac7e Opened AutoMovieMotionMachine.ts, prepareEntityMovement.ts, prepareMovementTravels.ts and prepareMovementLoad.ts. -->

Motion primitive for a machine taking a payload, carrying it and setting it down. It returns an `IAutoMovieMotionMovementEntity` with minimum-jerk tracks for the approach, carry and retreat phases, each starting at the previous phase's end (the first at `start`), the cues `grip` and `release`, and one load held by the authored holder between them.

It calls only array functions on the authored phases. Joint motion is computed by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, and the carried payload's pose by `packages/motions/src/internal/motion-compiler/movement/prepareMovementLoad.ts#prepareMovementLoad`, both called from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`. That load service checks the holder against the carrier's links, takes the two cue times from the carrier's instants and attaches the load with `AutoMovieCoreMotionFrame.attach`; this function states only the holder, the cue names and the authored placement.
