# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitSideways

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitSideways

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.sitSideways #dab2e9c Read the template, floorLieDown and lieDownRoutes. -->

Motion template. It declares a seat with both legs folded to one side, held three seconds, by giving the `sitSide` route to `packages/motions/src/internal/floor/floorLieDown.ts#floorLieDown`; it returns the prepared action or its findings. The solving is `packages/motions/src/internal/base/baseLieDown.ts#baseLieDown`.
