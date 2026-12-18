# packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.over

## @evidence ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.over

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.over #ece503c Opened overlayHumanActionChain.ts, overlayHumanActionChainMarkOverlay.ts, readHumanActionChainParts.ts, emptyHumanActionChain.ts and resolveHumanPerformanceSchedule.ts. -->

Template composition of overlaid acts. It returns a new chain. `packages/motions/src/internal/human-action-chain/overlayHumanActionChain.ts#overlayHumanActionChain` reads the sequence with `packages/motions/src/internal/human-action-chain/readHumanActionChainParts.ts#readHumanActionChainParts`, admits a tail intent or an existing overlay of this performer, builds the overlay on the record from `packages/motions/src/internal/human-action-chain/emptyHumanActionChain.ts#emptyHumanActionChain`, marks every intent `over` with `packages/motions/src/internal/human-action-chain/overlayHumanActionChainMarkOverlay.ts#overlayHumanActionChainMarkOverlay` and places it in parallel with the carrier. All of this arranges composition records.

The overlays' times are computed by the compiler's `packages/motions/src/internal/performance-schedule/resolveHumanPerformanceSchedule.ts#resolveHumanPerformanceSchedule`, which also reports their channel conflicts.
