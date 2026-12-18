# packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.push

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.push

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.push #17e51f4 Opened the method, its floorMark helper, pushCarrier.ts, CARRIER_WALK.ts, releasedCuts.ts and retentiveCuts.ts. -->

Motion template that walks a loaded carrier along one level leg, pushing or pulling. Paths are under `packages/motions/src/`. It states the caller's floor mark as a world transform and forwards to `internal/carrier/pushCarrier.ts#pushCarrier`, which declares a walk with no arm swing and the facing for its direction, a `custodyPush` with the caller's handles, resistance and arrival pose, and release or retaining cuts from `internal/carrier/releasedCuts.ts#releasedCuts` and `internal/carrier/retentiveCuts.ts#retentiveCuts`, and runs `internal/carrier/CARRIER_WALK.ts#CARRIER_WALK`. The pace, trunk effort and carrier path are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
