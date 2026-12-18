# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareCarry

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareCarry

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareCarry #4438266 Read the function, the operand dispatch and prepareCustodyCarry in full; the function only wraps its props. -->

This Motion primitive declares that hands keep carrying a prop they already hold between two instants. It returns an `IAutoMovieMotionHumanPartCustodyCarry`, the operand `custodyCarry` with the authored props and no phases, and calls no function and computes nothing.

The compiler answers that operand in `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` with `packages/motions/src/internal/custody/prepareCustodyCarry.ts#prepareCustodyCarry`. It reads the grip of every named hand at entry and refuses when one does not hold the prop. For the upright orientation it adds a level track on each hand, and it states the grip contacts and holds over the interval.
