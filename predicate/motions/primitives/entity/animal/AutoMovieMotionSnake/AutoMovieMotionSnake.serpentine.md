# packages/motions/src/primitives/entity/animal/AutoMovieMotionSnake.ts#AutoMovieMotionSnake.serpentine

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionSnake.ts#AutoMovieMotionSnake.serpentine

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionSnake.ts#AutoMovieMotionSnake.serpentine #474cbdd Opened AutoMovieMotionSnake.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a snake's lateral serpenoid undulation without a rig. It returns an `IAutoMovieMotionMovementEntity` with one `wave` travel in the root's XZ plane, carrying the authored links, timing, winding and optional bias.

It calls nothing. The curve and each link's angle are computed by the Motion compiler, `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
