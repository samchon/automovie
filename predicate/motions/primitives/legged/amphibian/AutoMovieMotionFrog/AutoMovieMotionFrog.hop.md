# packages/motions/src/primitives/legged/amphibian/AutoMovieMotionFrog.ts#AutoMovieMotionFrog.hop

## @evidence ../../../../../../packages/motions/src/primitives/legged/amphibian/AutoMovieMotionFrog.ts#AutoMovieMotionFrog.hop

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/amphibian/AutoMovieMotionFrog.ts#AutoMovieMotionFrog.hop #b50eb07 Opened AutoMovieMotionFrog.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for a frog hopping on its hind legs. It returns an entity movement with a `hop` course of the authored spring, body, ground point and repetitions.

It calls nothing. Flight, spring compression and the touchdown, takeoff and apex cues are computed by the Motion compiler in `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
