# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jumpingSideKick

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jumpingSideKick

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.jumpingSideKick #34a7b3b Opened the method, STRIKE_ROWS.ts and playFootStrike.ts. -->

A lead side kick at the top of a jump. Paths are under `packages/motions/src/`. The row `jumpingSideKick` of `internal/striking-actions/STRIKE_ROWS.ts#STRIKE_ROWS` sets `jump`, so `internal/striking-actions/playFootStrike.ts#playFootStrike` adds the take-off and arc and times the strike by them.

The jump's height in metres and its seconds come from the compiler's flight service.
