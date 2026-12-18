# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.separatingZip

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.separatingZip

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.separatingZip #76d9ebc Read the function, the operand dispatch and prepareHumanSeparatingZip in full; the function only wraps its props. -->

This Motion primitive declares joining or parting a separating zipper with one hand on the pin and one on the pull. It returns an `IAutoMovieMotionHumanPartHandSeparatingZip`, the operand `handSeparatingZip` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` calls `packages/motions/src/internal/fastening/prepareHumanSeparatingZip.ts#prepareHumanSeparatingZip`. The compiler orders the two strokes, requires both hands free, admits the guide and the entry state of the sliders, then runs `prepareHumanHandFasten` once for each end and publishes the stroke cues.
