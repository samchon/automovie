# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.handBack

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.handBack

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.handBack #dffe4d6 Read the function, the operand dispatch and gripHandBack in full; the function only wraps its props. -->

This Motion primitive declares resting the back of an open hand on a site of the performer's own body. It returns an `IAutoMovieMotionHumanPartHandBack`, the operand `handBack` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` calls `packages/motions/src/internal/grip/gripHandBack.ts#gripHandBack`. The compiler reaches a flat hand with its back against the site, turned by the authored degrees, claims the site and publishes a `grip` and a `release` event and a region contact.
