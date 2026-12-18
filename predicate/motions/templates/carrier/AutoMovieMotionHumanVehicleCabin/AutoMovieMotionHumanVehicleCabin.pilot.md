# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.pilot

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.pilot

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.pilot #64db6fb Opened the method, operateCabin.ts and CARRIED_RIDE.ts. -->

Motion template for a pilot who scans an instrument and moves the throttle while the other hand keeps the yoke. Paths are under `packages/motions/src/`. It forwards to `internal/vehicle-cabin/operateCabin.ts#operateCabin` with the yoke, instrument, throttle and their cue names, which declares the four phases, seated ride, grip, look and `gripDrive` swing and runs `internal/vehicle-riding/CARRIED_RIDE.ts#CARRIED_RIDE`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
