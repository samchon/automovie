# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.cue

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.cue

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.cue #56cd886 Read the function and the cue case of prepareHumanOperand. -->

This Motion primitive declares a signal to another entity, such as a rider's leg aid, without moving this body. It returns an `IAutoMovieMotionHumanPartCue` of type `cue` with its props and calls nothing.

The `cue` case of `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` prepares a part holding only the cued entity, the cue's name and the instant read from this clock. How that entity answers is not part of this function.
