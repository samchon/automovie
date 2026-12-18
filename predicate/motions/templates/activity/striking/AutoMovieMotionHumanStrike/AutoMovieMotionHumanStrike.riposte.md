# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.riposte

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.riposte

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.riposte #741ca8f Opened the method and playBladeAttack.ts. -->

Motion template for the answering thrust out of a parry. Paths are under `packages/motions/src/`. It hands the context unchanged to `internal/striking-blade/playBladeAttack.ts#playBladeAttack`, which without a cut line declares a point thrust through the target.

The thrust starts from whatever pose the parry left, which the compiler carries; the template computes nothing.
