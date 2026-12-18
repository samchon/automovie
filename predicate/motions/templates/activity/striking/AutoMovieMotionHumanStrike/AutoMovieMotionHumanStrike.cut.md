# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cut

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cut

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cut #15f689d Opened the method and playBladeAttack.ts. -->

Motion template for a cut from overhead. Paths are under `packages/motions/src/`. It fixes `from: "above"` over the caller's parameters and returns `internal/striking-blade/playBladeAttack.ts#playBladeAttack`, which declares one weapon strike with a swing along the line and phases that take their lengths from that operation.

The swing's path, speed and phase seconds are computed by the compiler's strike service.
