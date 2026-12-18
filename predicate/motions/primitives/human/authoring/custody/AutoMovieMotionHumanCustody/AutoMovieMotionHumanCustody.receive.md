# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.receive

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.receive

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.receive #7bd45c8 Read the function, the operand dispatch, custodyReceive and planGrip in full; the function only wraps its props. -->

This Motion primitive declares the receiving half of a hand-over. It returns an `IAutoMovieMotionHumanPartCustodyReceive`, the operand `custodyReceive` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` passes it to `packages/motions/src/internal/custody/custodyReceive.ts#custodyReceive`. A declined hand-over moves nothing. A withdrawn or mimed one only reaches toward the meeting. Otherwise the compiler checks that the offered prop can follow a hand and has a free site, then plans the grip with `packages/motions/src/internal/grip/planGrip.ts#planGrip`, trying the other end of a long handle when the first is out of reach, and adds a `taken` event when the clock has none.
