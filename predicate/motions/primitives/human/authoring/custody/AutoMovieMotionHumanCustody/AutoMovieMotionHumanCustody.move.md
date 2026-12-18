# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.move

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.move

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.move #be6b99a Read the function, the operand dispatch and custodyMove in full; the function only wraps its props. -->

This Motion primitive declares a held prop passing through authored poses in a named frame, led by one hand. It returns an `IAutoMovieMotionHumanPartCustodyMove`, the operand `custodyMove` with its props, and calls no function.

The compiler serves it from `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` with `packages/motions/src/internal/custody/custodyMove.ts#custodyMove`. Each pose becomes a live goal for the prop, levelled against the frame when the orientation is upright. A key may instead state a place from frames: that target is the goal itself, with any frame read off the moved prop kept where the prop stood as the action was entered, and an upright carriage refuses it. The lead arm is fitted through those goals and kept to the end of the action, the other hand closes on its support site when one is named, and the lead grip is recorded as a contact and a hold.
