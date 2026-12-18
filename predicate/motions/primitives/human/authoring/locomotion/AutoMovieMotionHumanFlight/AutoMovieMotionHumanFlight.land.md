# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.land

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.land

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.land #f11b722 Read the function and prepareFlightLand in full, and the compiler's dispatch of flightLand. -->

Motion primitive. A landing is stated as a `flightLand` operation: the bearing feet, ground, targets, knee depth and instants. The context overload gives that statement and the clock to `packages/motions/src/internal/motion-compiler/flight/prepareFlightLand.ts#prepareFlightLand`, which the motion compiler also dispatches to. The touchdown reading, sole placement, level check and absorption are computed by that service; this function only separates `phases` from the rest.
