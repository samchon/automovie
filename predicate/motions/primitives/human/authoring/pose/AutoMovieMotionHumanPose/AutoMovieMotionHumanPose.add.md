# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add #560e486 Opened both overloads and poseAdd.ts. -->

Motion primitive for angles added over the body. The one-argument form returns the declaration `IAutoMovieMotionHumanPartAdd`. The context form returns `IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>` from `packages/motions/src/internal/pose/poseAdd.ts#poseAdd`, the compiler's kernel for the `add` operand. The method computes nothing.

That kernel reads the window from the clock, settles skill ranges and joint limits in `packages/motions/src/internal/motion-compiler/support/settleSupportJoints.ts#settleSupportJoints`, keys the window in `packages/motions/src/internal/motion-influence/humanInfluenceKeys.ts#humanInfluenceKeys` and bakes each bone with `packages/motions/src/internal/prepared-tracks/prepareHumanJointTrack.ts#prepareHumanJointTrack`.
