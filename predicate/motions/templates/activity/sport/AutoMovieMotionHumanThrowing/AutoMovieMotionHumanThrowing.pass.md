# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.pass

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.pass

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.pass #630c038 Opened the method and its local openHand helper. -->

Motion template for a staged one-handed pass. Paths are under `packages/motions/src/`. It declares two phases from the authored seconds, a launch at the given velocity with a swing through the authored release frame and follow distance, and an open hand by the file's `openHand` helper, then calls `internal/layered-action/performLayered.ts#performLayered`.

The swing, the arm and the flight are computed by the compiler; the template computes nothing.
