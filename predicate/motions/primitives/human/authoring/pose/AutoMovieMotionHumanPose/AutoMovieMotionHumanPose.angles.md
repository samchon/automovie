# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.angles

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.angles

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.angles #d7fc624 Opened the method and humanPostureHeadingAngles.ts with its GIMBAL constant. -->

Motion primitive giving the yaw, pitch and roll form of a rotation, returned as `Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">`. It calls `packages/motions/src/internal/body-kinematics/humanPostureHeadingAngles.ts#humanPostureHeadingAngles`, which rotates the world axes by the caller's quaternion and reads Y-X-Z angles with a gimbal branch at a vertical pitch.

The value depends on the passed rotation alone, the inverse restatement of `heading`; no body, scene or other action enters, so it is not a motion calculation.
