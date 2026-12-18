# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareSample

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareSample

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareSample #5664f9b Opened the method and prepareExternalHumanFrame.ts. -->

Motion primitive preparing a reader of a target's frame with its velocity, angular velocity and acceleration. It takes the `sample` reader of `packages/motions/src/internal/reference-frames/prepareExternalHumanFrame.ts#prepareExternalHumanFrame`, a reference-frame service of the motion compiler, with the caller's target and delay.

The motion derivatives are computed by that service's frame reader when sampled. The primitive only returns the reader and computes nothing.
