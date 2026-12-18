# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.cut

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.cut

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.cut #dbce9f1 Opened the method and playBladeAttack.ts. -->

Motion template for a cut along one of eight lines. Paths are under `packages/motions/src/`. It fills an absent line with `above` and returns `internal/striking-blade/playBladeAttack.ts#playBladeAttack`, which takes the line's direction from a constant table and declares one strike with its swing, outcome, recourse and phases read from that operation.

The contact point, path, speed and seconds are computed by the compiler.
