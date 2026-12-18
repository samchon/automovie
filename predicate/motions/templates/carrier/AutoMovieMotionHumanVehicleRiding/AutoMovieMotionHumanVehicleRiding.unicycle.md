# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.unicycle

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.unicycle

Motion template for a seated unicyclist with feet on moving pedals. Paths are under `packages/motions/src/`. It declares one pedal phase, a seated `ride` and two live footPlants on the pedal sites, and runs `internal/vehicle-riding/CARRIED_RIDE.ts#CARRIED_RIDE`. The carried seat and the feet that follow the crank are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
