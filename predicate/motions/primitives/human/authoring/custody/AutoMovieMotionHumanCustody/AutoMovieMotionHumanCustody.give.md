# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.give

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.give

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.give #d553165 Read the function, the operand dispatch and custodyGive in full; the function only wraps its props. -->

This Motion primitive declares the giving half of a hand-over at a meeting both performers name. It returns an `IAutoMovieMotionHumanPartCustodyGive`, the operand `custodyGive` with its props, and calls no function.

The operand is answered by `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` through `packages/motions/src/internal/custody/custodyGive.ts#custodyGive`. The compiler finds the held prop, requires the default hand-over overlap before the release when the prop is transferred, reads the meeting frame at the contact, turns it for an upright prop or a round handle, reaches the hand there, opens the fingers after a transfer and publishes the grip contact and the `release` event.
