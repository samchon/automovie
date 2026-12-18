# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.drive

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.drive

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.drive #8ce8dee Read the function, the operand dispatch and prepareGripDrive in full; the function only wraps its props. -->

This Motion primitive declares driving a mechanism with a hand or fingertip through a press, turn, slide or swing. It returns an `IAutoMovieMotionHumanPartGripDrive`, the operand `gripDrive` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` calls `packages/motions/src/internal/grip/prepareGripDrive.ts#prepareGripDrive`. The compiler orders the instants, resolves the articulation and the travel amount, shapes a minimum-jerk stroke between two stops, keeps the hand on the moving site, closes the fingers on a gripped part and publishes the joint drive with `drive` and `driven` events.
