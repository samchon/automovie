# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMechanicalBull

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMechanicalBull

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMechanicalBull #a8990ab Opened the method and CARRIED_RIDE.ts. -->

Motion template for a one-handed mechanical bull ride. Paths are under `packages/motions/src/`. It declares approach and held phases, an astride `ride` on the caller's seat with its share and attitude, and one grip on the handle for the chosen hand, and runs `internal/vehicle-riding/CARRIED_RIDE.ts#CARRIED_RIDE`. The counter-tilt and the live grip are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
