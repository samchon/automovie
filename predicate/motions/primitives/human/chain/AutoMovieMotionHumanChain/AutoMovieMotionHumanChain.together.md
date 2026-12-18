# packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.together

## @evidence ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.together

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.together #d79ee3b Opened the method, joinHumanActionChains.ts, ChainCore.play, createHumanActionIntent.ts and resolveHumanPerformanceSchedule.ts. -->

Template composition of a joint act. It returns `IAutoMovieChain`. It calls `packages/motions/src/internal/human-action-chain/joinHumanActionChains.ts#joinHumanActionChains`, which refuses one person taking two parts and builds a declaration: the parallel of the incoming chains followed by the parallel of each part's act, obtained through `packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.subject` and `packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.play`, which records it with `packages/motions/src/internal/human-action-chain/createHumanActionIntent.ts#createHumanActionIntent`.

When the joint act starts is computed by the compiler's `packages/motions/src/internal/performance-schedule/resolveHumanPerformanceSchedule.ts#resolveHumanPerformanceSchedule`.
