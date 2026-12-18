# packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.subject

## @evidence ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.subject

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.subject #048fd29 Read the method, the ChainCore constructor and emptyHumanActionChain.ts. -->

Template composition. It returns a new `AutoMovieMotionHumanChain` holding one performer's id and the record from `packages/motions/src/internal/human-action-chain/emptyHumanActionChain.ts#emptyHumanActionChain`, `{ type: "sequence", parts: [] }`, a declaration. No time or value is computed; the compiler's `packages/motions/src/internal/performance-schedule/resolveHumanPerformanceSchedule.ts#resolveHumanPerformanceSchedule` places the acts later appended to it.
