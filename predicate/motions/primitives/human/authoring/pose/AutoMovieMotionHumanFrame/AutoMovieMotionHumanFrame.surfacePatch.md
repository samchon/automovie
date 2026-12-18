# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.surfacePatch

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.surfacePatch

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.surfacePatch #20627bb Read the whole function, which calls nothing. -->

Motion primitive. It returns the declaration `IAutoMovieMotionFrameTargetSurfacePatch` by spreading the caller's surface and placement after `type: "surfacePatch"`. Nothing is called.

The nearest point of a disc or the offset from its centre is computed by the compiler when the reach, look or contact operation that holds the frame reads it.
