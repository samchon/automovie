# packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.myriapodTravel

## @evidence ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.myriapodTravel

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.myriapodTravel #7e17344 Opened AutoMovieMotionInvertebrate.ts, prepareEntityMovement.ts, prepareMovementCourse.ts and prepareMovementTravels.ts. -->

Motion primitive for a centipede or millipede drawn after its head. It declares a `path` course, a `trail` of the segments' lengths and gaps, and a `stride` over every segment's pairs in order.

It calls only array mapping and flattening. Where each segment trails on the path and when each foot lands are computed by `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse` and `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
