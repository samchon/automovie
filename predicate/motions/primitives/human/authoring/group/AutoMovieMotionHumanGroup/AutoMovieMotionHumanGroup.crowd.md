# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.crowd

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.crowd

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.crowd #3c81f2f Opened the method, groupCrowd.ts, declareGroupFrames.ts, declareGroupPace.ts and declareGroupWalker.ts. -->

Motion primitive for members walking to goals around one another. It returns a `IAutoMovieMotionHumanFormationMember` per member through `packages/motions/src/internal/group/groupCrowd.ts#groupCrowd`, which attaches each member's goals, states the pace distribution with `packages/motions/src/internal/group/declareGroupPace.ts#declareGroupPace`, names groups that stay together and declares an `avoiding` spacing through `packages/motions/src/internal/group/declareGroupFrames.ts#declareGroupFrames`. The avoidance, speeds and positions are not computed here. No compiler operation reads the `avoiding` spacing or the `member` frame yet.
