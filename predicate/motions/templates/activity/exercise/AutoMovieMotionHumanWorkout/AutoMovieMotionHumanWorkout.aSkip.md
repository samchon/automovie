# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.aSkip

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.aSkip

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.aSkip #716ced8 Read the method, aSkip helper, footPlaces and AutoMovieMotionHumanDominance.other. -->

Motion template for alternating knee-drive skips. `packages/motions/src/internal/workout-planning/aSkip.ts#aSkip` alternates the driven side with `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.other`, lays out the authored drive, push, flight, absorb and return seconds, and declares a balanced `AutoMovieMotionHumanBase.support` with `footPlaces` contacts, one flight per skip and authored knee and arm angles as keys. The action decides at the last landing and is composed by `performLayered`; the compiler computes the hop.
