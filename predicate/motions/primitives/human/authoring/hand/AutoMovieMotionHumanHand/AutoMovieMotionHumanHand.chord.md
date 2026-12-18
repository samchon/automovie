# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.chord

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.chord

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.chord #da0e2dc Read the function, declareHumanPress and the operand dispatch in full. -->

This Motion primitive declares several fingertips of one hand going down together on separate sites. It passes the listed keys and the shared instants to `packages/motions/src/internal/hand/declareHumanPress.ts#declareHumanPress`, which copies each key into a contact with the shared touch, time, hold and rest and marks the arms kept, and returns an `IAutoMovieMotionHumanPartPressSites`.

It computes nothing beyond that mapping. Its `pressSites` operand has no case in `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`, so a performance that states it is refused.
