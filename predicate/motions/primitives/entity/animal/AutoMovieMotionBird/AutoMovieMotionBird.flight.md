# packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.flight

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.flight

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.flight #adfe69e Opened AutoMovieMotionBird.ts, prepareEntityMovement.ts, prepareMovementCourse.ts and prepareMovementTravels.ts. -->

Motion primitive for a bird flying a prescribed course. It tags the authored course `flight` and combines it with the wings.

Its one call is `packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.bindWings`, a declaration builder. The body path is computed by `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse` and the stroke by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
