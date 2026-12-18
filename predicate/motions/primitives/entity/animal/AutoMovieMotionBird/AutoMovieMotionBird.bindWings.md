# packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.bindWings

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.bindWings

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.bindWings #70e5965 Opened AutoMovieMotionBird.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for wing strokes on a bird carried by any course. It returns an `IAutoMovieMotionMovementEntity` with the given course and one `wings` travel spreading the authored wing dimensions, stroke and joint bindings.

It calls nothing. The stroke angles at each film time are computed by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, reached from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
