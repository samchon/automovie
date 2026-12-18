# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.arc

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.arc

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.arc #f44755a Read the Flight primitive file, isArc, prepareFlightArc and prepareFlight in full. -->

Motion primitive. With one argument `arc` declares a flight without turns as the `flight` operation. With a context it returns an `IAutoMovieResult` of the prepared part from one of two motion compiler services. The local `isArc` picks by which keys the props name. Props without any airborne-only key go to `packages/motions/src/internal/motion-compiler/flight/prepareFlightArc.ts#prepareFlightArc`, which solves a missing take-off velocity, checks a landing and writes the root's parabola. Other props lose their clock and go to `packages/motions/src/internal/motion-compiler/flight/prepareFlight.ts#prepareFlight`, the service the compiler's `prepareHumanOperand` calls for a `flight` operation. The primitive derives no number.
