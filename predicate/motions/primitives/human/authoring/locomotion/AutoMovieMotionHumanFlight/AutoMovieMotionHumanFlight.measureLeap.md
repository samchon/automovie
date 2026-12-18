# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.measureLeap

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.measureLeap

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.measureLeap #1b7089b Read the function, measureFlightLeap, prepareSeatedLeap, prepareSeatedLeapCarriage and refuseSeatedLeapNoFlight in full. -->

Motion primitive. `measureLeap` reports a seat release's flight as `ILeapMeasure`. It forwards context and props to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/leap/measureFlightLeap.ts#measureFlightLeap`, which keeps the measure computed by `prepareSeatedLeap`. The primitive computes nothing.
