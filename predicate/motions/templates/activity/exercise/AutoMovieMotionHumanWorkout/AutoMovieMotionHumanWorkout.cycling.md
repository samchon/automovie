# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.cycling

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.cycling

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.cycling #423d38b Read the method, cycleMachine and rideMachine. -->

Motion template for an exercise bike. `packages/motions/src/internal/workout-planning/machine/cycleMachine.ts#cycleMachine` names one phase per revolution and keys the crank at 360 degrees per turn, then `packages/motions/src/internal/workout-planning/machine/rideMachine.ts#rideMachine` declares a seated `AutoMovieMotionHumanBase.ride` with both pedal sites, two `AutoMovieMotionHumanGrip.on` hands already holding, and a `drive` of the machine joint. The action decides at `pedalled` and is composed by `performLayered`; the compiler places the seated body on the turning pedals.
