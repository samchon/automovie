# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.prepareFall

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.prepareFall

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.prepareFall #db63171 Read the function and prepareFlightFallPlacement in full. -->

Motion primitive. `prepareFall` prepares a fall once, returning an `IAutoMovieResult` of its measures and a later placement. It passes context, props and the exit second, 0 by default, to the motion compiler's `packages/motions/src/internal/motion-compiler/flight/prepareFlightFallPlacement.ts#prepareFlightFallPlacement`. The path, the measures and the placement on a window are built there; the primitive adds nothing.
