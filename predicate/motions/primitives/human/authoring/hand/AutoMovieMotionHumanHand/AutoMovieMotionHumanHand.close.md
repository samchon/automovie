# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.close

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.close

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.close #6389bf3 Read the function, the operand dispatch, prepareHumanClosure and handClose in full; the function only wraps its props. -->

This Motion primitive declares the fingers closing on a site of a prop, another performer or the own body, and opening again. It returns an `IAutoMovieMotionHumanPartHandClose`, the operand `handClose` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` passes it to `packages/motions/src/internal/motion-compiler/composition/prepareHumanClosure.ts#prepareHumanClosure`, which refuses two opening paths, resolves the preshape peak and drops the events when asked, then calls `packages/motions/src/internal/hand/handClose.ts#handClose`. That service returns the joint part that `prepareHandClosure` fits against the site.
