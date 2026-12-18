# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareAt

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareAt

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.prepareAt #f6bda82 Opened the method, prepareReferenceFrameAt.ts and prepareExternalHumanFrame.ts. -->

Motion primitive preparing a reader of a target's world frame. It forwards to `packages/motions/src/internal/reference-frames/prepareReferenceFrameAt.ts#prepareReferenceFrameAt`, a reference-frame service of the motion compiler.

A fixed world target is returned unchanged; any other target is bound through `packages/motions/src/internal/reference-frames/prepareExternalHumanFrame.ts#prepareExternalHumanFrame`, which reads the frame from the posture and providers, with the optional delay. The primitive computes nothing.
