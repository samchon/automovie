# packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbitFromState

## @evidence ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbitFromState

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbitFromState #03039f6 Opened AutoMovieMotionSpacecraft.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for the orbit that an authored position and velocity enter. It returns an `IAutoMovieMotionMovementEntity` with the state as the `orbit` course's entry.

It calls no function and derives no elements. Turning the state into an orbit and sampling it belong to the Motion compiler in `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, called by `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
