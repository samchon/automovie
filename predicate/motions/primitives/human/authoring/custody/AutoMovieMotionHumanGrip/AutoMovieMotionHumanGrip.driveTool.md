# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.driveTool

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.driveTool

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.driveTool #a6ad9e2 Read the function, the operand dispatch and gripDriveTool in full; the function only wraps its props. -->

This Motion primitive declares seating a held tool in a mating contact and turning the joint under it. It returns an `IAutoMovieMotionHumanPartGripDriveTool`, the operand `gripDriveTool` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` serves it with `packages/motions/src/internal/grip/gripDriveTool.ts#gripDriveTool`. The compiler reads the joint's turned frame, converts the tool's mating site into a wrist goal with the authored clearance, reaches and follows it with a pinned wrist through engagement, turn and return, and publishes the drive while the tool stays held.
