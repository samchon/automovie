# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.bind

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.bind

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.bind #9fe8779 Opened the method and playBladeParry.ts. -->

Motion template for staying on the attacker's blade. Paths are under `packages/motions/src/`. It is the parry with `hold` fixed at one authored second, passed to `internal/striking-blade/playBladeParry.ts#playBladeParry`, which keeps the meeting still for that long before the hand comes back.

Nothing is computed here; the meeting is the parry's compiler work.
