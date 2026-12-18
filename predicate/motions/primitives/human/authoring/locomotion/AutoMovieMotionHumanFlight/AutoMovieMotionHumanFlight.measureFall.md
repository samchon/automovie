# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.measureFall

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.measureFall

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.measureFall #26ab427 Read the function and prepareFlightFallPlacement in full. -->

Motion primitive. `measureFall` reports when a fall opens and lands, as `IFallMeasure`. It calls the motion compiler's `packages/motions/src/internal/motion-compiler/flight/prepareFlightFallPlacement.ts#prepareFlightFallPlacement` with exit second 0, and keeps from the result only the `measure` it computed there, with its findings; a failure carries a null value. The fall path is prepared by that service and nothing is derived here.
