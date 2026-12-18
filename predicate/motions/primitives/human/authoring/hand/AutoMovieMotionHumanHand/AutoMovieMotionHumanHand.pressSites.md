# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressSites

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressSites

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.pressSites #d90630c Read the function and the operand dispatch in full; the function only wraps its props. -->

This Motion primitive declares sites pressed in order or together while the arms carry the hands. It returns an `IAutoMovieMotionHumanPartPressSites`, the operand `pressSites` with its props unchanged, and calls no function.

The compiler has no service for this operand: `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` has no `pressSites` case and returns its unserved-operation refusal. The declaration is complete but no motion can yet be produced from it.
