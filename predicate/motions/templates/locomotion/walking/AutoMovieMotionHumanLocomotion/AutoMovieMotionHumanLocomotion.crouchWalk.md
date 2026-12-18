# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.crouchWalk

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.crouchWalk

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.crouchWalk #14dd447 Read the method and performWindowedTravel. -->

Motion template. It declares a low walk: `AutoMovieMotionHumanBase.travel` with the slow pace unless given and a gait bob of mean `pelvis` and zero amplitude, composed by `performWindowedTravel`. The pelvis height is the author's value; the compiler solves the legs for it.
