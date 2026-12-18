# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run #f9810ef Read the method, declareWalk, performTravel and RUN_INTERRUPTS. -->

Motion template. It declares a run to a floor point, the pace `run` when none is given. It calls `declareWalk` for the travel and `performTravel` for the composition with the `RUN_INTERRUPTS` cut table, which lets a jump leave from any footfall. Flight phases and footfalls are computed by the compiler from the declared pace.
