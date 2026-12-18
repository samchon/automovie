# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slapped

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slapped

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slapped #9227d2e Opened contact-response/give.ts and GIVE.ts. -->

Template that forwards to `give` with the literal choices `part: "head"` and `way: "away"`, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. The caller's `IAutoMovieMotionHumanLexiconStageFightParams["slapped"]` parameters are spread and `packages/motions/src/internal/human-reaction/contact-response/give.ts#give` is called, which declares the sided head tilt and runs `packages/motions/src/internal/human-reaction/contact-response/give/GIVE.ts#GIVE`.

No value is computed here; the compiler's `lookTilt` operation solves the turn.
