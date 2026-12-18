# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.grabbed

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.grabbed

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.grabbed #3acba7b Opened contact-response/give.ts and GIVE.ts. -->

Template that forwards to `give` with the literal choices `part: "trunk"` and `way: "toward"`, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. It spreads the caller's `IAutoMovieMotionHumanLexiconStageFightParams["grabbed"]` and calls `packages/motions/src/internal/human-reaction/contact-response/give.ts#give`, which declares a trunk lean toward the grabbing hand and runs `packages/motions/src/internal/human-reaction/contact-response/give/GIVE.ts#GIVE`.

The lean angle and hips travel are solved by the compiler's `trunkLean` operation, not here.
