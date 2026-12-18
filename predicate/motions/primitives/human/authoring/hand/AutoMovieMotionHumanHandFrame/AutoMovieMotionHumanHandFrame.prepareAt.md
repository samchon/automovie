# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareAt

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareAt

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareAt #66e9e77 Read the primitive file and prepareHumanHandFrameAt in full. -->

Motion primitive. `prepareAt` returns a reader from a performance second to an `IAutoMovieMotionHumanHand.IFrame`. It forwards its arguments to the motion compiler's `packages/motions/src/internal/motion-compiler/hand-frame/prepareHumanHandFrameAt.ts#prepareHumanHandFrameAt`, which binds the performer and the surface's required bones once and reads the frame from the displayed bones. The primitive computes nothing.
