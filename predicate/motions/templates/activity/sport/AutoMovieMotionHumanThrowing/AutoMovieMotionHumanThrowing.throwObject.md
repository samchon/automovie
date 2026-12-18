# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwObject

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwObject

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwObject #3fa28c7 Opened the method, strikeTarget.ts, playThrow.ts, playWindmill.ts and releaseWrist.ts. -->

Motion template for throwing at a target. Paths are under `packages/motions/src/`. It decides the throwing side as a record (given, the holder or the dominant hand), names the target frame with `internal/striking-actions/strikeTarget.ts#strikeTarget` and calls `internal/throwing/playWindmill.ts#playWindmill` or `internal/throwing/playThrow.ts#playThrow`.

Both helpers declare phases, launch, hand and, for the windmill, footwork and trunk turn, with places in arm and stature shares (`internal/throwing/releaseWrist.ts#releaseWrist`), skill ranges and constant tables, and call `internal/layered-action/performLayered.ts#performLayered`. The release speed, scatter and poses are computed by the compiler; the template computes nothing.
