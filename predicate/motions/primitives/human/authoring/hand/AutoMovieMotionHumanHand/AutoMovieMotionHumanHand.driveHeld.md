# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.driveHeld

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.driveHeld

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.driveHeld #a532c09 Read the function, the operand dispatch and handDriveHeld in full; the function only wraps its props. -->

This Motion primitive declares one finger of the holding hand working a hinge or slider of the held prop. It returns an `IAutoMovieMotionHumanPartHandDriveHeld`, the operand `handDriveHeld` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` calls `packages/motions/src/internal/hand/handDriveHeld.ts#handDriveHeld`. The service requires a contact that rides a joint with a declared travel, orders the four instants, rides the pad goal along the stops between rest and travel and publishes the digit tracks with the joint's drive curve.
