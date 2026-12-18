# packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.arm

## @evidence ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.arm

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.arm #ff5fa49 Read the primitive file and measureHumanArm in full. -->

Motion primitive. `arm` returns a length in metres. It forwards the body and the end name to the motion compiler's `packages/motions/src/internal/motion-compiler/body-measure/measureHumanArm.ts#measureHumanArm`, which sums the upper arm and forearm and adds half or all of the hand. The primitive computes nothing.
