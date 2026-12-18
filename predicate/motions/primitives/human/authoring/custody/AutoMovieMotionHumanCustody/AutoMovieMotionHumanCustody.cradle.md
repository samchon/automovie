# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.cradle

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.cradle

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.cradle #8d89251 Read the function, the operand dispatch and prepareCustodyCradle in full; the function only wraps its props. -->

This Motion primitive declares laying a carried body in the crook of one arm, with an optional sway. It returns an `IAutoMovieMotionHumanPartCustodyCradle`, the operand `custodyCradle` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` serves it with `packages/motions/src/internal/prop-custody/prepareCustodyCradle.ts#prepareCustodyCradle`. The compiler requires a nape or crook site, lays that site on the cradling elbow, sets the other palm under the body's back, moves both arms there from the entry pose on a minimum-jerk share, and rocks both goals about the lead shoulder by the sway.
