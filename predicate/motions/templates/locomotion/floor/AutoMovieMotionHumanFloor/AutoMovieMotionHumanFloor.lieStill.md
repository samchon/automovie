# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieStill

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieStill

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieStill #9bcfc52 Read the template and floorLieDown. -->

Motion template. It declares lying down into the chosen position and keeping it three seconds: it passes the context, the position and a hold of 3 s to `packages/motions/src/internal/floor/floorLieDown.ts#floorLieDown`, and returns the prepared action or its findings. The descent is solved by `packages/motions/src/internal/base/baseLieDown.ts#baseLieDown`.
