# packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.slew

## @evidence ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.slew

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.slew #23815aa Opened AutoMovieMotionSpacecraft.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for a turn in place between two attitudes. It returns an `IAutoMovieMotionMovementEntity` with two states at the same position, the start and end rotations, and the authored rate, acceleration and jerk limits; the second state's time is left open.

It calls no function. The turn's duration and rotation profile are found by the Motion compiler in `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, entered from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
