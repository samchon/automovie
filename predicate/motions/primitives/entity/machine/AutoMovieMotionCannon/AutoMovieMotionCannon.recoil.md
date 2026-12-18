# packages/motions/src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.recoil

## @evidence ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.recoil

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/machine/AutoMovieMotionCannon.ts#AutoMovieMotionCannon.recoil #41089fd Opened AutoMovieMotionCannon.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a fired cannon. It returns an `IAutoMovieMotionMovementEntity` with the authored `recoil` travel, the laid elevation held when given, and with a run-up a minimum-jerk track from the authored recoil distance back to zero plus a `roll` of the named wheels along the slide.

It calls no function. The kick from shot momentum, the braking and the wheel turns are computed by the Motion compiler in `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
