# packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.approachCart

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.approachCart

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.approachCart #6f2ccba Opened the method, approachCarrier.ts, handleGrip.ts and CARRIER_WALK.ts. -->

Motion template that walks to a cart and closes both hands on its handles. Paths are under `packages/motions/src/`. It forwards to `internal/carrier/approachCarrier.ts#approachCarrier`, which declares a walk to the station before the two handle sites, phases timed by the walk and the longer of the two aimed reaches, and two grips from `internal/carrier/handleGrip.ts#handleGrip`, then runs `internal/carrier/CARRIER_WALK.ts#CARRIER_WALK`. The station, route, reach times and grips are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
