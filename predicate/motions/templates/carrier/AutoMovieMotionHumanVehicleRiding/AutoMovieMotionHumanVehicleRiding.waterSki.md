# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.waterSki

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.waterSki

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.waterSki #02ce283 Opened the method, waterGlide.ts, gripPair.ts and CARRIED_GLIDE.ts. -->

Motion template for a water skier holding the tow handle. Paths are under `packages/motions/src/`. It forwards to `internal/vehicle-riding/waterGlide.ts#waterGlide` with the cue `towHeld`, which declares the glide on two ski sites under the boat's pull with two grips from `internal/vehicle-riding/gripPair.ts#gripPair` and runs `internal/vehicle-riding/CARRIED_GLIDE.ts#CARRIED_GLIDE`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
