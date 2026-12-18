# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitOnFloor

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitOnFloor

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitOnFloor #52779b9 Read the template, floorLieDown and lieDownRoutes. -->

Motion template. It declares sitting on the floor with the legs extended for three seconds, as the `sitLong` route of `packages/motions/src/internal/floor/floorLieDown.ts#floorLieDown`, and returns the prepared action or its findings. It adds no computation; the compiler's `packages/motions/src/internal/base/baseLieDown.ts#baseLieDown` makes the movement.
