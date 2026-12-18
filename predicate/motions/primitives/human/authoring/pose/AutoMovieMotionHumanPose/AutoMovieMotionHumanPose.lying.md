# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lying

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lying

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lying #fa1c95a Opened the method and writeLyingOrientation.ts with LAID. -->

Motion primitive giving the posture angles of a lying body, returned as `Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">`. It calls `packages/motions/src/internal/floor-support/recovery/writeLyingOrientation.ts#writeLyingOrientation`, which composes the heading turn, the fixed face-up quarter turn `LAID` and the long-axis turn and reads them back through `packages/motions/src/internal/body-kinematics/humanPostureHeadingAngles.ts#humanPostureHeadingAngles`.

Both inputs come from the arguments, so this changes representation and reads no body or scene.
