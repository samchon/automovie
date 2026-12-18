# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareDistance

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareDistance

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareDistance #73eb674 Opened the method, prepareHumanReferenceDistance.ts and prepareReferenceFrameAt.ts. -->

Motion primitive preparing a distance reader between two targets. It forwards to `packages/motions/src/internal/reference-frames/prepareHumanReferenceDistance.ts#prepareHumanReferenceDistance`, a reference-frame service of the motion compiler.

The service prepares both frames with `packages/motions/src/internal/reference-frames/prepareReferenceFrameAt.ts#prepareReferenceFrameAt`, reads them at the requested second, gathers both findings and returns the core distance between their origins. The primitive computes nothing.
