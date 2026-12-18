# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.place

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.place

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.place #744255e Read the function, the operand dispatch and custodyPlace in full; the function only wraps its props. -->

This Motion primitive declares setting a held prop down, putting it on a body or mounting it, with optional stages, an approach and a second supporting hand. It returns an `IAutoMovieMotionHumanPartCustodyPlace`, the operand `custodyPlace` carrying the authored props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` serves the operand with `packages/motions/src/internal/custody/custodyPlace.ts#custodyPlace`. That service aims the held site at the destination frame, chooses the setback from the authored value or the default, fits the arm (retrying with a pinned wrist when a fixed bearing cannot be met), admits a rest against the surface, hands the prop to its new carrier, optionally closes the supporting hand, and relaxes the placing hand.
