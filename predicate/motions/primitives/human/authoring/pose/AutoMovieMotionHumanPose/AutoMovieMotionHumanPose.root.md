# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root #e53efe9 Opened both overloads, poseRoot.ts, humanPostureHeadingAngles.ts and poseKeysResult.ts. -->

Motion primitive for a body carried off its feet. The one-argument form returns the declaration `IAutoMovieMotionHumanPartPoseKeys` with `channels: ["root"]`. The context form returns `IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>` from `packages/motions/src/internal/pose/poseRoot.ts#poseRoot`, a compiler kernel that restates each rigid key as a posture key (entry posture, key position, velocity, time, and the key rotation's angles by `packages/motions/src/internal/body-kinematics/humanPostureHeadingAngles.ts#humanPostureHeadingAngles`) and calls `packages/motions/src/internal/pose/poseKeysResult.ts#poseKeysResult`, which places, times and fits the path.

The method computes nothing.
