# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.leap

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.leap

Motion primitive. `leap` asks for a leap from a moving seat and returns an `IAutoMovieResult` of the prepared part. It passes context and props to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/leap/prepareFlightLeap.ts#prepareFlightLeap`, which takes the release from `prepareSeatedLeap`, fits the landing footprints and writes the flight, landing, contacts and cues. The primitive computes nothing.
