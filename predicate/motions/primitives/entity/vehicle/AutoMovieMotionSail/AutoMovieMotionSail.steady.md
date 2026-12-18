# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.steady

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.steady

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.steady #f2376f7 Opened AutoMovieMotionSail.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for sailing one heading in a constant wind. It returns an `IAutoMovieMotionMovementEntity` with a `sail` course of the hull, sails and wind, and the run's first and last seconds.

It calls nothing. Speed, leeway, heel and trim are computed by the Motion compiler: `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement` calls `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`.
