# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.fall

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.fall

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.fall #54740bf Read the function and prepareFlightFall in full, and the compiler's dispatch of flightFall. -->

Motion primitive. `fall` records the exit, drag, canopy or line and landing as a `flightFall` operation. Called with a context it splits off the clock and delegates to `packages/motions/src/internal/motion-compiler/flight/prepareFlightFall.ts#prepareFlightFall`, the motion compiler's service for that operation, which reads the fall path, refuses a line it cannot yet serve and builds the part. The adapter forwards the result unchanged.
