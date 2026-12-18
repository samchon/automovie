# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.measureTether

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.measureTether

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.measureTether #76bd63a Read the function, measureFlightTether and prepareFlightTetherLaw in full. -->

Motion primitive. `measureTether` reports a cord's taut and lowest instants as `ITetherMeasure`. It forwards context and props to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/tether/measureFlightTether.ts#measureFlightTether`, which takes the measure from `prepareFlightTetherLaw` at second 0 and carries a null value on failure. The primitive computes nothing.
