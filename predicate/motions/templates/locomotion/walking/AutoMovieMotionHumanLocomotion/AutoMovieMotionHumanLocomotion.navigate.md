# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.navigate

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.navigate

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.navigate #2a92ae5 Read the method and performWindowedTravel. -->

Motion template. It turns a floor and destination into a walking `stepLocomote` with `path: [to]` and `within: floor`, then composes the window through `performWindowedTravel`. It plans no route: keeping to the floor is the compiler service's work.
