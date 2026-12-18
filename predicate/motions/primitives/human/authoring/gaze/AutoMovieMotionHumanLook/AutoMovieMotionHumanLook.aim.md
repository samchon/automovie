# packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.aim

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.aim

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.aim #b029237 Read the whole function, which calls nothing, and prepareAim.ts. -->

Motion primitive. It returns the declaration `IAutoMovieMotionHumanPartAim` (`{ type: "aim", props }`) that a bone or held prop points at a target, with the interval, axis, first free joint and target unchanged. Nothing is called.

The chain rotations that bring the axis onto the target are computed by the compiler's `packages/motions/src/internal/motion-compiler/reach/prepareAim.ts#prepareAim`.
