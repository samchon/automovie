# packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareFloor

## @evidence ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareFloor

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.ts#AutoMovieMotionHumanMeasure.prepareFloor #983fbaf Read the primitive file and prepareMeasureHumanFloor in full. -->

Motion primitive. `prepareFloor` returns a reader from the entered feet to a floor height in metres. It forwards to the motion compiler's `packages/motions/src/internal/motion-compiler/body-measure/prepareMeasureHumanFloor.ts#prepareMeasureHumanFloor`, which binds the ankle height and takes it from the lower entered ankle on each read. The primitive computes nothing.
