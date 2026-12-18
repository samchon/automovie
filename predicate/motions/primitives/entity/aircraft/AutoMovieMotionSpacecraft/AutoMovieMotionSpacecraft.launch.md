# packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.launch

## @evidence ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.launch

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.launch #8da4e64 Opened AutoMovieMotionSpacecraft.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for a staged ascent from a level pad. It returns an `IAutoMovieMotionMovementEntity` whose `ascent` course spreads the authored pad, clock, stages and pitch-over.

No function is called here. Thrust, mass depletion, staging and the gravity turn are integrated by the Motion compiler: `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse` hands the course to the ascent law, from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
