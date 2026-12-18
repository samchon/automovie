# packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.supportTransfer

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.supportTransfer

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.supportTransfer #b4549f0 Opened the method, crossDock.ts, CARRIER_BOARDING.ts and DOCK_CUTS.ts. -->

Motion template that steps both feet from one level surface to another. Paths are under `packages/motions/src/`. It forwards to `internal/carrier/crossDock.ts#crossDock`, which declares five phases at authored shares of the duration, a `board` operation with each sole's target on the destination site, and the cuts `internal/carrier/DOCK_CUTS.ts#DOCK_CUTS`, then runs `internal/carrier/CARRIER_BOARDING.ts#CARRIER_BOARDING`. The footfalls and the carried root are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
