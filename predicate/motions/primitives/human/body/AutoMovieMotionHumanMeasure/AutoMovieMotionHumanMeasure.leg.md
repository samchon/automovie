# packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.leg

## @evidence ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.leg

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.leg #b549d3b Read the primitive file and measureHumanLeg in full. -->

Motion primitive. `leg` returns a length in metres. It forwards the body and the end name to the motion compiler's `packages/motions/src/internal/motion-compiler/body-measure/measureHumanLeg.ts#measureHumanLeg`, which sums thigh and shank and adds the ankle height for the sole. The primitive computes nothing.
