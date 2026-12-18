# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.leanBack

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.leanBack

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.leanBack #4665d03 Opened contact-response/give.ts and GIVE.ts. -->

Template that forwards to `give` with the literal choices `part: "trunk"` and `way: "away"`, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. It spreads the caller's `IAutoMovieMotionHumanLexiconStageFightParams["leanBack"]` and calls `packages/motions/src/internal/human-reaction/contact-response/give.ts#give`, which declares a trunk lean away from the threat over the entered feet and runs `packages/motions/src/internal/human-reaction/contact-response/give/GIVE.ts#GIVE`.

Only the two literals are added. The compiler's `trunkLean` operation computes the lean.
