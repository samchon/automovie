# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.dodge

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.dodge

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.dodge #2137233 Opened striking-actions/playStep.ts, performLayered.ts, actBySide.ts, AutoMovieMotionHumanStrike.step, AutoMovieMotionHumanStep.ts and stepShuffleResult.ts. -->

Template that forwards to `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.step` with the literal direction `right` and one step, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. That step is `packages/motions/src/internal/striking-actions/playStep.ts#playStep`, which declares a shuffle through `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.shuffle`, guard hands through `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.hold` and a sided guard stance with `packages/motions/src/internal/guard-pose/actBySide.ts#actBySide` when a turn needs a pivot.

It performs them with `packages/motions/src/internal/layered-action/performLayered.ts#performLayered`, whose layers are compositions built by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The compiler computes foot travel in `packages/motions/src/internal/step/stepShuffleResult.ts#stepShuffleResult`.
