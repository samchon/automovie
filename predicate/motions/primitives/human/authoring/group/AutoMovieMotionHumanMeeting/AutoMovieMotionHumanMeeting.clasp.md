# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.clasp

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.clasp

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.clasp #cee5af7 Read the function, the operand dispatch, prepareHumanClosure and handClose in full. -->

This Motion primitive declares closing a hand round a partner's hand, as in a handshake. It builds an `IAutoMovieMotionHumanPartHandClose` whose target is the partner's site `palmLeft` or `palmRight`, matching the acting hand's side, and passes the remaining props through. That choice of name is its only logic.

The operand `handClose` is served by `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` through `packages/motions/src/internal/motion-compiler/composition/prepareHumanClosure.ts#prepareHumanClosure` and `packages/motions/src/internal/hand/handClose.ts#handClose`, which fit the fingers to the site over the window.
