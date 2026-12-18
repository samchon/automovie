# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.strideThrow

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.strideThrow

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.strideThrow #d5c2f1b Opened the method, its openHand helper and releaseWrist.ts. -->

Motion template for a throw with a stride. Paths are under `packages/motions/src/`. It declares fixed phases, a lunge of the opposite foot, a launch at the authored speed toward the point with a swing from `internal/throwing/releaseWrist.ts#releaseWrist` in arm lengths, and an open hand, then calls `internal/layered-action/performLayered.ts#performLayered`.

The stride, swing and flight are computed by the compiler; the template computes nothing.
