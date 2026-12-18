# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.run

Motion template. It declares a run to a floor point, the pace `run` when none is given. It calls `declareWalk` for the travel and `performTravel` for the composition with the `RUN_INTERRUPTS` cut table, which lets a jump leave from any footfall. Flight phases and footfalls are computed by the compiler from the declared pace.
