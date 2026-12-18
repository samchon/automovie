# packages/motions/src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.land

## @evidence ../../../../../../packages/motions/src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.land

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/airborne/AutoMovieMotionHumanAerial.ts#AutoMovieMotionHumanAerial.land #c871b14 Read the template, aerialLand, the land primitive and prepareFlightLand. -->

Motion template. It declares absorbing a touchdown and rising to stand, and returns the prepared action or its findings. `packages/motions/src/internal/aerial/aerialLand.ts#aerialLand` states one `absorb` phase as long as the `recover` parameter, the feet (both when absent), the fixture and the depth, through `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.land`. The arriving speed, the crouch and the placing of the feet come from `packages/motions/src/internal/motion-compiler/flight/prepareFlightLand.ts#prepareFlightLand`.
