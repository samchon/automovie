# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.articulate

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.articulate

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.articulate #3b2bd32 Opened AutoMovieMotionProp.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a prop moving its own joints. It stands the entity at its placement and turns each authored track into a `track` travel.

It calls only array mapping. The values along each profile, coupled followers and joint limits are computed by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
