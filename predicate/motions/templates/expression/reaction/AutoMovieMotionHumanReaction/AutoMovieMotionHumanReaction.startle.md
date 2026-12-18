# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.startle

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.startle

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.startle #0839805 Opened contact-response/flinch.ts and FLINCH.ts. -->

Template that forwards to the flinch at full size, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. It spreads the caller's `IStartle` parameters, fixes `intensity` to the literal 1 so that no manner shrinks the reflex, and calls `packages/motions/src/internal/human-reaction/contact-response/flinch.ts#flinch`, which declares the lean, neck and fists and runs `packages/motions/src/internal/human-reaction/contact-response/flinch/FLINCH.ts#FLINCH`.

It computes nothing; the compiler operations of the flinch resolve time and pose.
