# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOfPose

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOfPose

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame.ts#AutoMovieMotionHumanHandFrame.prepareOfPose #560fc4a Read the primitive file and prepareHumanHandFrameOfPose in full. -->

Motion primitive. `prepareOfPose` returns a reader from a pose to a hand surface frame. It forwards to the motion compiler's `packages/motions/src/internal/motion-compiler/hand-frame/prepareHumanHandFrameOfPose.ts#prepareHumanHandFrameOfPose`, which binds the surface, poses the required bones and reads the frame. The primitive computes nothing.
