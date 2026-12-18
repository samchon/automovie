# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.tram

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.tram

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.tram #c634f85 Opened AutoMovieMotionRail.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for one tram car on two track points. It declares a `path` course that takes the car's own length as its span and its mount when the car has one.

It calls no function. Placing both bogie points on the path and posing the body is done by `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
