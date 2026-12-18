# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.shoved

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.shoved

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.shoved #e4a2248 Opened balance/stagger.ts, STAGGER.ts, prepareHumanOperand.ts, prepareAnswerForce.ts and judgeAnswerForce.ts. -->

Template that forwards to the stagger with a literal push speed of 0.8 metres per second, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. It spreads the caller's `IAutoMovieMotionHumanLexiconStageFightParams["shoved"]` parameters, adds the speed and calls `packages/motions/src/internal/human-reaction/balance/stagger.ts#stagger`, which declares the `answerForce` step part and runs `packages/motions/src/internal/human-reaction/balance/stagger/STAGGER.ts#STAGGER`.

The shove computes nothing itself. The stepping answer is the compiler's `answerForce` operation, computed by `packages/motions/src/internal/motion-compiler/physics/prepareAnswerForce.ts#prepareAnswerForce` and reached from `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`; it refuses when 0.8 metres per second is absorbed without a step or makes the body fall.
