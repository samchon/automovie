# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.highHandContest

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.highHandContest

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.highHandContest #a6030fd Opened the method, playHighHandContest.ts and contestPalm.ts. -->

Motion template for contesting a shot. Paths are under `packages/motions/src/`. It returns `internal/court-basketball/playHighHandContest.ts#playHighHandContest`, which declares authored phases, a shallow crouch, an optional look at `floorPoint(at)`, two palms staged with `internal/court-basketball/contestPalm.ts#contestPalm` and `#contestElbow` in arm lengths, and cut rows, then hands them to `internal/layered-action/performLayered.ts#performLayered`.

The pose is computed by the compiler. The template computes nothing.
