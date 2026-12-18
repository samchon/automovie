# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOf

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOf

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOf #448cad6 Read the primitive file and prepareHumanHandFrameOf in full. -->

Motion primitive. `prepareOf` returns a reader from resolved world bones to a hand surface frame. It forwards to the motion compiler's `packages/motions/src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOf.ts#prepareHumanHandFrameOf`, which binds the surface through the compiler's hand placement. The primitive computes nothing.
