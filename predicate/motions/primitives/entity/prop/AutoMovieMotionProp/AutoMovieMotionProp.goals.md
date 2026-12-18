# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.goals

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.goals

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.goals #5e2ef73 Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive asking whether a thrown ball scores through a fixed mouth. It appends one `crossing` watch of the ball and goal to the flight.

It calls nothing. Whether the ball's path passes through the mouth is computed from the flight by the Motion compiler, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `rigid` movements today.
