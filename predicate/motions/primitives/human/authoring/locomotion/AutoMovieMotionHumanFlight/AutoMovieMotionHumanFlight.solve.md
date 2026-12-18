# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.solve

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.solve

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.solve #00b17ea Read the function and prepareFlightSolve in full. -->

Motion primitive. `solve` asks for the take-off velocity and duration between two points and returns an `IAutoMovieResult` of them. It passes context and props unchanged to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/prepareFlightSolve.ts#prepareFlightSolve`. The ballistic solution, the share-of-leg apex, the departure surface and every refusal are computed there.
