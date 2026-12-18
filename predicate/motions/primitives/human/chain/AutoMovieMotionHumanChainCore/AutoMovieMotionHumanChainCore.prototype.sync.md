# packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.sync

## @evidence ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.sync

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.sync #73518ca Opened syncHumanActionChain.ts, syncHumanActionChainApplyLatency.ts, human-hit-track name.ts and EVENT.ts, readHumanActionChainParts.ts and resolveHumanPerformanceSchedule.ts. -->

Template composition of a timing constraint. It returns a new chain. `packages/motions/src/internal/human-action-chain/syncHumanActionChain.ts#syncHumanActionChain` reads the sequence with `packages/motions/src/internal/human-action-chain/readHumanActionChainParts.ts#readHumanActionChainParts`, checks the tail, names a hit's track with `packages/motions/src/internal/human-hit-resolution/human-hit-track/name.ts#name` and the data `packages/motions/src/internal/human-hit-resolution/human-hit-track/EVENT.ts#EVENT`, copies a latency choice with `packages/motions/src/internal/human-action-chain/syncHumanActionChainApplyLatency.ts#syncHumanActionChainApplyLatency` and wraps the last part in Core's `AutoMovieCoreComposition.at` with offset, event, index and align. It builds a declaration.

The aligned second is computed by the compiler's `packages/motions/src/internal/performance-schedule/resolveHumanPerformanceSchedule.ts#resolveHumanPerformanceSchedule`.
