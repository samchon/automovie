# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.keys

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.keys

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.keys #2cb5fce Opened both overloads, poseKeysResult.ts and the dispatch of poseKeys in prepareHumanOperand.ts. -->

Motion primitive for keyed postures. With one argument it returns the declaration `IAutoMovieMotionHumanPartPoseKeys` (`{ type: "poseKeys", props }`) holding the caller's keys, channels, support and frame. With a context it returns `IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>` from `packages/motions/src/internal/pose/poseKeysResult.ts#poseKeysResult`, the motion compiler's keyed-pose kernel, which `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` also calls for the `poseKeys` operand. The method computes no value.

That kernel does the computing: `preparePoseKeyTimes` and `placeHumanPoseKeys` resolve times and placements, `prepareViaPoints` fits the spline over root, heading and joint coordinates, `admitRanges` refuses a path past a joint range, and support placement, goal tracks and prepared curves are built from the fitted spline.
