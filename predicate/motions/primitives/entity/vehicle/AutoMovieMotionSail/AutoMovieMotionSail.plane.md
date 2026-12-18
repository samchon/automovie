# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.plane

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.plane

Motion primitive for a hard-chine hull on the plane. It returns an entity movement with a `planing` course of the authored hull and running condition over the run's window.

It calls no function. Trim, rise and wetted length follow from Savitsky's relations inside the Motion compiler, `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, entered from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
