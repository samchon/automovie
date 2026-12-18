# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwBall

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwBall

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwBall #b5eebad Opened the method and playThrow.ts. -->

Motion template for delivering a held ball. Paths are under `packages/motions/src/`. It names a level world frame at the caller's point, takes the given or dominant hand and returns `internal/throwing/playThrow.ts#playThrow` with the chosen style.

The helper declares the style's scattered release and swing and calls `internal/layered-action/performLayered.ts#performLayered`. The compiler computes speed, flight and poses; the template computes nothing.
