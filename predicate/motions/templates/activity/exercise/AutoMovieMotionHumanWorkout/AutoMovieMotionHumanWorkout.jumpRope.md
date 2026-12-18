# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.jumpRope

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.jumpRope

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanWorkout.ts#AutoMovieMotionHumanWorkout.jumpRope #58e3aaf Read the method, workout-planning jumpRope, footPlaces and performLayered. -->

Motion template for skipping a turned rope. `packages/motions/src/internal/workout-planning/jumpRope.ts#jumpRope` lays out each turn's phases from the authored period and flight (the ground time is a quarter of their difference, a plain split of declared seconds), declares ball-of-foot contacts with `packages/motions/src/internal/workout-planning/standing-exercise/footPlaces.ts#footPlaces` in an `AutoMovieMotionHumanBase.support` with one flight per turn, closes both hands on the handle sites with `AutoMovieMotionHumanGrip.on`, and keys the rope joint's travel as a `drive` effect, one revolution per turn. It runs through `packages/motions/src/internal/layered-action/performLayered.ts#performLayered`; the compiler solves support, flight and drive.
