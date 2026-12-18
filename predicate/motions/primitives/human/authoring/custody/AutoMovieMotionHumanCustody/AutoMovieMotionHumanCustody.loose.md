# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.loose

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.loose

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.loose #3242148 Read the function, the operand dispatch and custodyLoose in full; the function only wraps its props. -->

This Motion primitive declares a prop leaving a launcher along the line between two of its own points, at a stated speed. It returns an `IAutoMovieMotionHumanPartCustodyLoose`, the operand `custodyLoose` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` answers through `packages/motions/src/internal/custody/custodyLoose.ts#custodyLoose`, which refuses a negative speed or a point the prop does not declare. It adds the releasing hand's sampled velocity to the speed along that line, starting from the prop's frame at the release.
