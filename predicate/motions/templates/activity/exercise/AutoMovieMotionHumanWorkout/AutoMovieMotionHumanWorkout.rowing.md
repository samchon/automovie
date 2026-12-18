# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.rowing

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.rowing

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.rowing #ac6d963 Read the method, rowMachine and rideMachine. -->

Motion template for an ergometer. `packages/motions/src/internal/workout-planning/machine/rowMachine.ts#rowMachine` declares four phases per stroke (catch, leg end, finish, hands away) from the authored seconds and keys the seat and handle slides between zero, the seat stroke and each slide's own stroke. `rideMachine` keeps seat, feet and hands on the machine and drives both joints; the action decides at the last `finish`. It returns the prepared result of `performLayered`, and the compiler solves the rider against the moving sites.
