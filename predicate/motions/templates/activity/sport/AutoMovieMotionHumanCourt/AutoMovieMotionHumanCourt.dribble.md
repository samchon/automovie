# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.dribble

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.dribble

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.dribble #f956aa8 Opened the method and playDribble.ts. -->

Motion template for dribbling. Paths are under `packages/motions/src/`. It returns `internal/court-basketball/playDribble.ts#playDribble`, which lays out `count` push and release phases from the authored period and contact, declares a palm goal at the authored offset from the root ridden down by `stroke`, a flat hand and one rebound launch per push, and hands them to `internal/layered-action/performLayered.ts#performLayered`.

The phase lengths come from the caller's seconds alone; the hand path and the ball's bounce are computed by the compiler. The template computes nothing.
