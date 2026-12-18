# packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.pushCart

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.pushCart

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.pushCart #4474dad Opened the method, its floorMark helper, pushCarrier.ts, CARRIER_WALK.ts, releasedCuts.ts and retentiveCuts.ts. -->

Motion template that pushes a cart ahead and stops on its handles. Paths are under `packages/motions/src/`. It forwards to `internal/carrier/pushCarrier.ts#pushCarrier` with the direction `push` and a target that is either the caller's floor point as a world transform or, when none is given, the cart's arrival pose holding the entered offset from the root. That function declares a walk, a `custodyPush` along the cart's entry pose and arrival, and the cuts `internal/carrier/releasedCuts.ts#releasedCuts` or `internal/carrier/retentiveCuts.ts#retentiveCuts`, and runs `internal/carrier/CARRIER_WALK.ts#CARRIER_WALK`. The kept target, the walk and the pushed path are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
