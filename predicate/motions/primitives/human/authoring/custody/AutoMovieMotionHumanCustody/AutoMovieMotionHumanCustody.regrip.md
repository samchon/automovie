# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.regrip

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.regrip

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.regrip #e410b3d Read the function, the operand dispatch and custodyRegrip in full; the function only wraps its props. -->

This Motion primitive declares a change of grip on a prop: a twist, a shift, a roll or a pass to the other hand. It returns an `IAutoMovieMotionHumanPartCustodyRegrip`, the operand `custodyRegrip` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` hands the operand to `packages/motions/src/internal/custody/custodyRegrip.ts#custodyRegrip`, which refuses a window that does not move forward, a twist beyond the forearm's arc and a site of another prop. It then either regrips in the same hand through `prepareFixedHeldPropRegrip` or passes the prop to the other hand.
