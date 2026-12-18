# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.share

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.share

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.share #c30ecb6 Read the function, the operand dispatch and prepareCustodyShareResult in full; the function only wraps its props. -->

This Motion primitive declares one prop following one path while several hands, possibly of several performers, hold it. It returns an `IAutoMovieMotionHumanPartCustodyShare`, the operand `custodyShare` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` answers with `packages/motions/src/internal/prepared-tracks/prepareCustodyShareResult.ts#prepareCustodyShareResult`. It requires a free rigid prop and at least one hand of this performer, traces the course of the prop, samples the body beneath at the hands' instants, binds each hand to its site and fits each arm, with a second attempt when only reach failed. The first holder's performer publishes the prop's root track.
