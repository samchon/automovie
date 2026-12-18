# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounced

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounced

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounced #2bb5bb7 Read the function and measureFlightBounce in full. -->

Motion primitive. `bounced` times a trampoline bout and returns an `IAutoMovieResult` of its seconds and heights. It hands the body's mass, read from the context, and the caller's bed to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/bounce/measureFlightBounce.ts#measureFlightBounce`. The admission of the bed, the spring depth and the flight and contact times are computed there.
