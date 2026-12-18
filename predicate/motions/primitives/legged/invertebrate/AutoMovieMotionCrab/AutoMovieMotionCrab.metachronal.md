# packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionCrab.ts#AutoMovieMotionCrab.metachronal

## @evidence ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionCrab.ts#AutoMovieMotionCrab.metachronal

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionCrab.ts#AutoMovieMotionCrab.metachronal #e2139eb Opened AutoMovieMotionCrab.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a metachronal stepping wave of four walking pairs. It declares a `stride` travel with the authored pairs, clock, lag and opposition.

It calls nothing. Phases and touchdown times of each foot are computed by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, reached through `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
