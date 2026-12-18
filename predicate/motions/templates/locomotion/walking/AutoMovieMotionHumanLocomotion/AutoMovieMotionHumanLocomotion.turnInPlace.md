# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.turnInPlace

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.turnInPlace

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.turnInPlace #d8bdde0 Read the whole method. -->

Motion template. It declares a turn without travel: a `stepLocomote` in walk mode with the author's `facing` and `turn: "step"` and no path, inside the wait-move-hold window of `performWindowedTravel`. The turning steps are computed by the compiler.
