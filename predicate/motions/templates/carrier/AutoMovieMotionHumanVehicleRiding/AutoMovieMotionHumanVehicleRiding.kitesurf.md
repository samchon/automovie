# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.kitesurf

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.kitesurf

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.kitesurf #c4986dd Opened the method, waterGlide.ts, gripPair.ts and CARRIED_GLIDE.ts. -->

Motion template for a kiteboard rider holding the kite bar. Paths are under `packages/motions/src/`. It forwards to `internal/vehicle-riding/waterGlide.ts#waterGlide` with the cue `barHeld`, which declares the deck glide under the kite's pull with two grips from `internal/vehicle-riding/gripPair.ts#gripPair` and runs `internal/vehicle-riding/CARRIED_GLIDE.ts#CARRIED_GLIDE`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
