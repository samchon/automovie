# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.sequence

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.sequence

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.sequence #6bdf684 Read the function, the operand dispatch and prepareHumanHandSequence in full; the function only wraps its props. -->

This Motion primitive declares one hand's digits passing through keys of poses and contacts, as in signing or knitting. It returns an `IAutoMovieMotionHumanPartHandSequence`, the operand `handSequence` with its props, and calls no function.

The compiler reaches it from `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` through `packages/motions/src/internal/gesture-vocabulary/phrases/prepareHumanHandSequence.ts#prepareHumanHandSequence`. It admits the keys, fits each contacted digit on the body shown at its own key, refuses a miss beyond the touch default or a joint past its range, keeps held contacts, writes stop or pass joint curves and certifies that the digits clear each other.
