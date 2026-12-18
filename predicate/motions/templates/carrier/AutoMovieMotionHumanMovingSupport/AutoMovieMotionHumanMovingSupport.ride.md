# packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.ride

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.ride

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.ride #535f4ea Opened the method, CARRIER_STAND.ts, INTERRUPTS.ts and HUMAN_SURFACE_YIELDS.ts. -->

Motion template for standing on a moving deck. Paths are under `packages/motions/src/`. It declares one riding phase and a `stand` operation on the carrier with the caller's sway, and runs `internal/carrier/CARRIER_STAND.ts#CARRIER_STAND`, whose policy keeps the stance on `internal/moving-support/INTERRUPTS.ts#INTERRUPTS` and yields the upper-body channels of `internal/ground-contact/surface-motion/HUMAN_SURFACE_YIELDS.ts#HUMAN_SURFACE_YIELDS`. The sway and the soles in the deck's frame are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
