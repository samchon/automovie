# packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.play

## @evidence ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.play

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.play #8526e60 Opened the method, createHumanActionIntent.ts and resolveHumanPerformanceSchedule.ts. -->

Template composition of the next act. It returns a new chain. `packages/motions/src/internal/human-action-chain/createHumanActionIntent.ts#createHumanActionIntent` turns the playing into an `IAutoMovieIntent` holding the subject, capability name, the playing and an optional anchor, without running the template, and Core's `AutoMovieCoreChain.next` appends it. Both only record.

The template runs and its times are computed when the compiler's `packages/motions/src/internal/performance-schedule/resolveHumanPerformanceSchedule.ts#resolveHumanPerformanceSchedule` places the intent.
