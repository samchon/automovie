# packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareJoint

## @evidence ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareJoint

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareJoint #63b87b6 Read the primitive file and prepareMeasureHumanJoint in full. -->

Motion primitive. `prepareJoint` returns a reader from a posture's root and attitude to a world point. It forwards to the motion compiler's `packages/motions/src/internal/motion-compiler/body-measure/prepareMeasureHumanJoint.ts#prepareMeasureHumanJoint`, which binds the bone's rest point, hips by default, and places it by the posture's root and heading on each read. The primitive computes nothing.
