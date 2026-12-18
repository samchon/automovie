# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.lunge

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.lunge

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.lunge #5184965 Opened the method and playBladeAttack.ts. -->

Motion template for a lunging thrust. Paths are under `packages/motions/src/`. It fixes `advance: "lunge"` over the caller's parameters and returns `internal/striking-blade/playBladeAttack.ts#playBladeAttack`; without a cut line that declares a thrust whose recourse is to step and then lower.

How long the step is and how far the hips sink are computed by the compiler, only when the arm falls short.
