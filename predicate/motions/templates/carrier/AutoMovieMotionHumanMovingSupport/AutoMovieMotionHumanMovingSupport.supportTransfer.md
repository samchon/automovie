# packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.supportTransfer

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.supportTransfer

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.supportTransfer #dea70dd Opened the method, CARRIER_BOARDING.ts and TRANSFER_CUTS.ts. -->

Motion template that steps onto or off a moving deck. Paths are under `packages/motions/src/`. It declares lift, lead and boarded phases of the caller's lengths, a `board` operation with the caller's destinations, lead and hands, and the cuts `internal/moving-support/TRANSFER_CUTS.ts#TRANSFER_CUTS`, and runs `internal/carrier/CARRIER_BOARDING.ts#CARRIER_BOARDING`. The footfalls in each support's frame are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
