# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.drive

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.drive

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleCabin.ts#AutoMovieMotionHumanVehicleCabin.drive #4f2540b Opened the method, operateCabin.ts and CARRIED_RIDE.ts. -->

Motion template for a driver who checks a mirror and shifts while the other hand keeps the rim. Paths are under `packages/motions/src/`. It forwards to `internal/vehicle-cabin/operateCabin.ts#operateCabin` with the wheel as the control, the mirror as the checked target, the selector as the lever and the cue names, which declares approach, scan, stroke and recover phases, a seated ride, the grip, a head look and a swinging `gripDrive` on the other hand, and runs `internal/vehicle-riding/CARRIED_RIDE.ts#CARRIED_RIDE`. The ride, gaze and lever travel are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
