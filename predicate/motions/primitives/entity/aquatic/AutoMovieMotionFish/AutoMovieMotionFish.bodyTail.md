# packages/motions/src/primitives/entity/aquatic/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTail

## @evidence ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTail

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTail #8c0c0f0 Opened AutoMovieMotionFish.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a fish's or eel's lateral body wave. It returns an `IAutoMovieMotionMovementEntity` with a `wave` travel of `transverse` shape carrying the authored amplitude envelope and timing.

It calls nothing. The wave along the links is computed by the Motion compiler in `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
