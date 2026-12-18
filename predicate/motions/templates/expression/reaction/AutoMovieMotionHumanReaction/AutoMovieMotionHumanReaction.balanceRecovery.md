# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.balanceRecovery

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.balanceRecovery

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.balanceRecovery #90f4191 Opened balance/balanceRecovery.ts, BALANCE_RECOVERY.ts, AutoMovieMotionHumanStep.ts prepareHumanOperand.ts and prepareAnswerForce.ts. -->

Template composition of catching a bump, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>` from `packages/motions/src/internal/human-reaction/balance/balanceRecovery.ts#balanceRecovery`. It states an authored wait and recovery interval and one operand from `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.capture`, holding the caller's impulse at the `disturbed` cue.

The composition `packages/motions/src/internal/human-reaction/balance/balance-recovery/BALANCE_RECOVERY.ts#BALANCE_RECOVERY` is built by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The sway and recovery steps belong to the compiler's `answerForce` operation. The dispatcher `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` sends it to `packages/motions/src/internal/motion-compiler/physics/prepareAnswerForce.ts#prepareAnswerForce`, which computes them from the caller's impulse; the template computes nothing.
