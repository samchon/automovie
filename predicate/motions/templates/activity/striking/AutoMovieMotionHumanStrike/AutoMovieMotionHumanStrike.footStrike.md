# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.footStrike

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.footStrike

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.footStrike #111d652 Opened the method and playFootStrike.ts. -->

Motion template for heel and sole strikes. Paths are under `packages/motions/src/`. It returns `internal/striking-actions/playFootStrike.ts#playFootStrike`, which declares the foot strike, the turn on the other foot from a literal table and, for a jumping one, a take-off and an arc whose apex is a quarter of the leg, with phases timed by that arc.

The flight, its seconds, the turning support and the foot's path are computed by the compiler.
