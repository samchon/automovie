# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideScooter

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideScooter

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideScooter #287b92e Opened the method, handlebarRide.ts, gripPair.ts and CARRIED_RIDE.ts. -->

Motion template for riding a seated scooter. Paths are under `packages/motions/src/`. It forwards to `internal/vehicle-riding/handlebarRide.ts#handlebarRide` with the posture `seat`, which declares the ride with feet on the floorboard and two grips from `internal/vehicle-riding/gripPair.ts#gripPair` and runs `internal/vehicle-riding/CARRIED_RIDE.ts#CARRIED_RIDE`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
