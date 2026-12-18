# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.queue

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.queue

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.queue #e55288c Opened the method, groupQueue.ts, declareGroupFrames.ts, declareGroupPace.ts and declareGroupWalker.ts. -->

Motion primitive for a line stepping up. It returns the member frames of `packages/motions/src/internal/group/groupQueue.ts#groupQueue`: an `advancing` spacing with the walkers of `packages/motions/src/internal/group/declareGroupWalker.ts#declareGroupWalker`, the walking pace of `packages/motions/src/internal/group/declareGroupPace.ts#declareGroupPace`, the exit, the start and the delay. Who sets out and when a follower moves are the movement compiler's to work out; it does not yet read `advancing` frames.
