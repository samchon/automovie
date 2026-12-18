# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.capture

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.capture

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.capture #67a99e3 Read the whole method, prepareHumanOperand, prepareAnswerForce and judgeAnswerForce. -->

Motion primitive. It declares that a push is resisted: an `answerForce` part with the impulse in newton-seconds from the instant it acts until the body stands, `outcome` fixed at `resist`. It calls nothing. Whether the base of support absorbs the impulse or a step is needed, and where that step goes, is for the motion compiler. The return type is `IAutoMovieMotionHumanPartAnswerForce`. `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` serves it through `packages/motions/src/internal/motion-compiler/physics/prepareAnswerForce.ts#prepareAnswerForce`, which sways or steps as the push demands; `packages/motions/src/internal/motion-compiler/physics/judgeAnswerForce.ts#judgeAnswerForce` refuses a push that ends in a fall.
