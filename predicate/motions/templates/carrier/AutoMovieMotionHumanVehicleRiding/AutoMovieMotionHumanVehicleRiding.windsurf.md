# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.windsurf

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.windsurf

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.windsurf #4008ca8 Opened the method, waterGlide.ts, gripPair.ts and CARRIED_GLIDE.ts. -->

Motion template for a sailboard rider holding the boom. Paths are under `packages/motions/src/`. It forwards to `internal/vehicle-riding/waterGlide.ts#waterGlide` with the cue `boomHeld`, which declares approach and held phases, a deck `glide` with the caller's feet and pull, and two grips from `internal/vehicle-riding/gripPair.ts#gripPair`, and runs `internal/vehicle-riding/CARRIED_GLIDE.ts#CARRIED_GLIDE`. The stance against the pull and the grips are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
