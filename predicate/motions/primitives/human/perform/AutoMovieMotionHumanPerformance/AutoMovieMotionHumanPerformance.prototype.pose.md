# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.pose

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.pose

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.pose #e984358 Read the whole class and createMotionPlayback.ts. -->

Reader of the prepared film. It returns a function from film seconds to a person's `IAutoMoviePose` and only forwards to the playback, whose `pose` is bound per subject by `internal/performance-playback/prepareHumanPlaybackPose.ts#prepareHumanPlaybackPose`. Paths are under `packages/motions/src/`.

The pose is read from the compiled film and its baked windows.
