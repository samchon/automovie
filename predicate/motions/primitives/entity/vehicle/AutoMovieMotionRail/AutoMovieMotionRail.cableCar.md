# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.cableCar

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.cableCar

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.cableCar #bc33ea1 Opened AutoMovieMotionRail.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for a carriage on a cable. It returns an entity movement whose `path` course carries the cable, the run and the authored mount of the carriage.

It calls nothing. The guide point along the cable and the carriage's hang are computed by the Motion compiler in `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, reached through `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
