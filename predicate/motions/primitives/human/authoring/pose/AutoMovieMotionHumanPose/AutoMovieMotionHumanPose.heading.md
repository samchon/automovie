# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.heading

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.heading

Motion primitive giving the rotation form of a stated heading, returned as `IAutoMovieQuaternion`. It calls `packages/motions/src/internal/body-kinematics/humanPostureHeading.ts#humanPostureHeading`, which multiplies the fixed-axis turns `YAW`, `PITCH` and `ROLL` of the three angles and normalizes.

The result depends on the three parameters alone, so it changes the unit of the declaration and computes no motion.
