# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.turn

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.turn

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.turn #0ccfd10 Opened AutoMovieMotionSail.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for a tack or jibe. The authored turn rides along as a field of the sail course; choosing whether the wind is crossed at bow or stern is left to the compiler.

It calls `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.steady`, which builds the declaration. The shortest turn, speed loss and heel are computed in `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
