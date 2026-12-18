# packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.until

## @evidence ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.until

Template composition of a cut. It returns a new chain. `packages/motions/src/internal/human-action-chain/cutHumanActionChain.ts#cutHumanActionChain` reads the sequence with `packages/motions/src/internal/human-action-chain/readHumanActionChainParts.ts#readHumanActionChainParts`, refuses an empty or already synced tail and copies the last intent with the tagged `until` added. It states where the act is cut.

The cut's second and whether it is admissible are computed by the compiler's `packages/motions/src/internal/performance-schedule/resolveHumanPerformanceSchedule.ts#resolveHumanPerformanceSchedule`.
