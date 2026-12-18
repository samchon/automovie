# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.knockdown

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.knockdown

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.knockdown #b9a5dcc Opened balance/knockdown.ts, KNOCKDOWN.ts and the range constants. -->

Template composition of being knocked down, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>` from `packages/motions/src/internal/human-reaction/balance/knockdown.ts#knockdown`. It states range-valued falling and seated intervals, the authored or one-second hold on the floor and one `lieDown` declaration routed through `sit` and `supine`.

`packages/motions/src/internal/human-reaction/balance/knockdown/KNOCKDOWN.ts#KNOCKDOWN` takes that declaration as its base and is built by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The compiler reads the ranges in `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength` and computes the descent, floor contact and resting pose in `packages/motions/src/internal/base/baseLieDown.ts#baseLieDown`.
