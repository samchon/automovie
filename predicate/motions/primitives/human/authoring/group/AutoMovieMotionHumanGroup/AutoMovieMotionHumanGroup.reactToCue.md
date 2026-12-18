# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.reactToCue

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.reactToCue

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.reactToCue #41687ea Opened the method, prepareGroupReaction.ts, GROUP_REACTION.ts, declareHumanTargetFrame.ts and prepareBuiltinMotion.ts. -->

Motion primitive combining one gesture with a gaze for a member of a crowd, returning the prepared result with `reaction` and `reactionSettled` events. It calls `packages/motions/src/internal/group/prepareGroupReaction.ts#prepareGroupReaction`, which takes the gesture's clock and operations from `AutoMovieMotionHumanGesture.prepareStroke`, prefixes a declared delay of 0.06 to 0.28 s, adds a live `lookAt` whose frame `packages/motions/src/internal/reference-frames/declareHumanTargetFrame.ts#declareHumanTargetFrame` states from the target, and hands them to `packages/motions/src/internal/group/GROUP_REACTION.ts#GROUP_REACTION`. The delay draw and every posed frame belong to the motion compiler.
