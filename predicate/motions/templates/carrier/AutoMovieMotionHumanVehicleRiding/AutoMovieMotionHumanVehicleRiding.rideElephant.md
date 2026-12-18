# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideElephant

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideElephant

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideElephant #7c5f9ae Opened the method and CARRIED_RIDE.ts. -->

Motion template for riding an elephant astride. Paths are under `packages/motions/src/`. It declares one riding phase and an astride `ride` on the caller's seat, and runs `internal/vehicle-riding/CARRIED_RIDE.ts#CARRIED_RIDE`. The carried pelvis and thighs are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
