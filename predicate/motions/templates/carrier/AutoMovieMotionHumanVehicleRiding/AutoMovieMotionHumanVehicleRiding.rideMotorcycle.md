# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMotorcycle

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMotorcycle

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMotorcycle #0f56546 Opened the method, handlebarRide.ts, gripPair.ts and CARRIED_RIDE.ts. -->

Motion template for riding a motorcycle astride. Paths are under `packages/motions/src/`. It forwards to `internal/vehicle-riding/handlebarRide.ts#handlebarRide` with the posture `astride`, which declares approach and held phases, a ride with feet on the pegs and no counter-share, and two grips from `internal/vehicle-riding/gripPair.ts#gripPair`, and runs `internal/vehicle-riding/CARRIED_RIDE.ts#CARRIED_RIDE`. The lean and the grips are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
