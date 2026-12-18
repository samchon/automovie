# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.velocityFromPush

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.velocityFromPush

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.velocityFromPush #0ee3a0d Read the function and flightVelocityFromPush in full. -->

Motion primitive. `velocityFromPush` takes a solved flight and a push's seconds and returns an `IAutoMovieResult` of a velocity. It forwards both to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/flightVelocityFromPush.ts#flightVelocityFromPush`, which refuses a push that is not positive and shares the level advance between the push and the flight. The primitive computes nothing.
