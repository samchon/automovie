# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.strike

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.strike

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.strike #46fb71f Read the function, the operand dispatch and custodyStrike in full; the function only wraps its props. -->

This Motion primitive declares a loose prop sent away by a body part or a held tool at an impact instant. It returns an `IAutoMovieMotionHumanPartCustodyStrike`, the operand `custodyStrike` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` runs `packages/motions/src/internal/custody/custodyStrike.ts#custodyStrike`. The compiler refuses a fixed or carried prop, computes a deflection from the striking surface or aims at the target or velocity, checks tangency for a sphere contact, and publishes the launch with an event at the impact.
