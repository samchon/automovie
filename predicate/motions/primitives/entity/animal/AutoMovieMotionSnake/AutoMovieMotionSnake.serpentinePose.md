# packages/motions/src/primitives/entity/animal/AutoMovieMotionSnake.ts#AutoMovieMotionSnake.serpentinePose

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionSnake.ts#AutoMovieMotionSnake.serpentinePose

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionSnake.ts#AutoMovieMotionSnake.serpentinePose #7b4cfbd Opened AutoMovieMotionSnake.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for the serpentine wave on a snake's own hinges at a placement. It binds the authored hinges to the wave, stands the root at the placement and sets the start and end of the window.

It calls no function. Hinge angles are computed by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, entered through `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
