# packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land

## @evidence ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land #f9b6699 Opened AutoMovieMotionSpacecraft.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for a powered descent onto a pad at an authored second. It returns an `IAutoMovieMotionMovementEntity` with two states, the burn's entry state and the pad at touchdown, under a uniform gravity pull and the authored thrust and tilt limits. The authored `sink` is written as a downward velocity component.

It calls nothing. The burn's path and thrust attitude between those two states are solved by `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, which `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement` calls.
