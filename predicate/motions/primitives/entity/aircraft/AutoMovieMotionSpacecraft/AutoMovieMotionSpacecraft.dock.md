# packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.dock

## @evidence ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.dock

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.dock #7f0d475 Opened AutoMovieMotionSpacecraft.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for an approach to a port and a straight closing run to contact. It returns an `IAutoMovieMotionMovementEntity` with three states in the target frame: departure (with the authored attitude when given), the corridor point and contact, each approach carrying its axis, distance and closing speed, under an `orbital` pull at the target's rate.

It calls nothing. Relative orbital motion and the corridor geometry are solved by `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
