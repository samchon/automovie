# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.floorHold

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.floorHold

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.floorHold #4994787 Read the method and floorWorkoutHold. -->

Motion template for a plank or downward dog held on four stations. `packages/motions/src/internal/workout-planning/floorWorkoutHold.ts#floorWorkoutHold` declares a `AutoMovieMotionHumanBase.support` ending `leaning`, with both palms and both feet (toes for a plank, soles for downward dog) at the authored frames, settle and hold phases from the authored seconds, and no cuts. The compiler's support service computes the pose between the contacts; the composition goes through `performLayered`.
