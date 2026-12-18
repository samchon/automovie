# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rollerSkate

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rollerSkate

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rollerSkate #7afc118 Opened the method and CARRIED_GLIDE.ts. -->

Motion template for two pushes and a coast on skates. Paths are under `packages/motions/src/`. It declares three phases of the caller's lengths and a `glide` on runners with the caller's route and one stroke per side, and runs `internal/vehicle-riding/CARRIED_GLIDE.ts#CARRIED_GLIDE`. The route, the lean into bends and the strokes are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
