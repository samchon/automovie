# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanDarts.ts#AutoMovieMotionHumanDarts.throwDart

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanDarts.ts#AutoMovieMotionHumanDarts.throwDart

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanDarts.ts#AutoMovieMotionHumanDarts.throwDart #e8af12c Opened the method and keyJoints.ts. -->

Motion template for a dart throw. Paths are under `packages/motions/src/`. It declares four fixed phases from the caller's seconds, keys the throwing arm over the entered frame with `internal/layered-action/keyJoints.ts#keyJoints` at the authored ready, release and follow angles (`AutoMovieMotionHumanPose.keys`), launches the dart toward the board site, opens the hand and hands the declaration to `internal/layered-action/performLayered.ts#performLayered`.

The pose path and the flight are computed by the compiler; the template computes nothing.
