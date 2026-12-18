# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.tether

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.tether

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.tether #29469df Read the function, prepareFlightTether, prepareFlightTetherLaw and prepareFlightTetherFree in full. -->

Motion primitive. `tether` asks for a fall on an elastic cord and returns an `IAutoMovieResult` of the prepared part. It passes context and props to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/tether/prepareFlightTether.ts#prepareFlightTether`, which builds the slack and elastic spans from `prepareFlightTetherLaw` and writes the root track and cues. The primitive computes nothing.
