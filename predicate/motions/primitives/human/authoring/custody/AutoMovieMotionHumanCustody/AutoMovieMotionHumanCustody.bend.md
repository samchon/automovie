# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.bend

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.bend

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.bend #0c572d4 Read the function, the operand dispatch and prepareCustodyBend in full; the function only wraps its props. -->

This Motion primitive declares bending a held, hinged pole whose tip is planted while the top hand travels. It returns an `IAutoMovieMotionHumanPartCustodyBend`, the operand `custodyBend` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` passes the operand and its path to `packages/motions/src/internal/motion-compiler/grip/prepareCustodyBend.ts#prepareCustodyBend`. At each instant the compiler measures the distance from the plant to the grip, turns it into hinge travels, halves a span until the tip stays on the plant within half the site tolerance, and turns the prop in the hand so that its tip meets the plant.
