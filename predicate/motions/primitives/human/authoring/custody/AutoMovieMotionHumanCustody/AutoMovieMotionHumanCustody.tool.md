# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.tool

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.tool

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.tool #721819c Read the function, the operand dispatch and prepareCustodyTool in full; the function only wraps its props. -->

This Motion primitive declares that a held prop is being worked as a tool, naming its working point, line and edge. It returns an `IAutoMovieMotionHumanPartCustodyTool`, the operand `custodyTool` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` reaches `packages/motions/src/internal/motion-compiler/grip/prepareCustodyTool.ts#prepareCustodyTool`, which requires the prop in an entry hand and each named site among the prop's contacts and records the wielded tool in the plan. It moves nothing.
