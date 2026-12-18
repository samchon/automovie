# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounce

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounce

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.bounce #50d9a9d Read the function, prepareFlightBounce, measureFlightBounce, refuseFlightBounceBed and writeFlightBounceJoint in full. -->

Motion primitive. `bounce` asks for a trampoline bout in an action's context and returns an `IAutoMovieResult` of the prepared part. It passes context and props to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/bounce/prepareFlightBounce.ts#prepareFlightBounce`. That service checks the bed and the feet, takes the stages from `measureFlightBounce`, and writes the root and bed tracks, foot contacts and cues. The primitive computes nothing.
