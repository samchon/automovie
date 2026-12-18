# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.deadHang

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.deadHang

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.deadHang #c837986 Read the method, apparatusHold and SUSPENDED. -->

Motion template for a straight-arm hang on a bar. It reuses `packages/motions/src/internal/apparatus/apparatusHold.ts#apparatusHold` with apparatus `bar`, so both hands grip the authored sites, the base ends `hanging` and a cut after `held` keeps the grips. The prepared action is composed by the compiler; the template adds no calculation of its own.
