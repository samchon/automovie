# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.hangRings

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.hangRings

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.hangRings #dc7eea0 Read the method, apparatusHold and APPARATUS_SUPPORT. -->

Motion template for hanging from two still rings. It calls `apparatusHold` with `rings`, whose `APPARATUS_SUPPORT` entry is the same suspended grip support as the bar; each authored target is that ring's own settled grip. Approach and hold are the caller's fixed seconds, and the compiler solves the hanging body.
