# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.crowd

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.crowd

Motion primitive for members walking to goals around one another. It returns a `IAutoMovieMotionHumanFormationMember` per member through `packages/motions/src/internal/group/groupCrowd.ts#groupCrowd`, which attaches each member's goals, states the pace distribution with `packages/motions/src/internal/group/declareGroupPace.ts#declareGroupPace`, names groups that stay together and declares an `avoiding` spacing through `packages/motions/src/internal/group/declareGroupFrames.ts#declareGroupFrames`. The avoidance, speeds and positions are not computed here. No compiler operation reads the `avoiding` spacing or the `member` frame yet.
