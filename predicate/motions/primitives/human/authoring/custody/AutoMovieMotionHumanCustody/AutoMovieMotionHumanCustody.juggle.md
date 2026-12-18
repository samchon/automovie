# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.juggle

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.juggle

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.juggle #b556432 Read the function, the operand dispatch and prepareCustodyJuggle in full; the function only wraps its props. -->

This Motion primitive declares a siteswap juggle: its pattern, height, dwell, props, leading hand and drops. It returns an `IAutoMovieMotionHumanPartCustodyJuggle`, the operand `custodyJuggle` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` calls `packages/motions/src/internal/prepared-tracks/prepareCustodyJuggle.ts#prepareCustodyJuggle` with its ballistic velocity law. The compiler reads the throw schedule, keys each hand between its release and catch places, solves every flight to the receiving palm, and publishes launches, catches, contacts, holds and `throwN` and `catchN` events. The hand places are fixed shares of stature that the service's own comment calls provisional.
