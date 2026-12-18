# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.kick

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.kick

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.kick #bfb700a Opened the method and playKick.ts. -->

Motion template for a round or push kick. Paths are under `packages/motions/src/`. It returns `internal/striking-actions/playKick.ts#playKick`, which declares a leg strike with its chamber places in thigh and shank lengths from the hip, the support foot's pivot for a round kick and a redirect window out of another kick's chamber.

The chamber, the pivot's angle from the hip's range, the timing entered from a running kick and the leg's path are computed by the compiler.
