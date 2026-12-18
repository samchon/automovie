# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lyingAngles

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lyingAngles

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.lyingAngles #3910808 Opened the method, LIE_DOWN_POSES, lie-down-poses/pose.ts, bent.ts and HumanHandShape. -->

Motion primitive exposing the four lying postures as `Record<"supine" | "prone" | "lateralLeft" | "lateralRight", IAutoMovieMotionHumanJoints.Angles>`. It copies with `structuredClone` the joint tables of `packages/motions/src/internal/floor-support/recovery/LIE_DOWN_POSES.ts#LIE_DOWN_POSES`, so an editing caller changes no shared table.

The entries are written by `packages/motions/src/internal/floor-support/recovery/lie-down-poses/pose.ts#pose` and `packages/motions/src/internal/floor-support/recovery/lie-down-poses/bent.ts#bent`, which place authored numbers on named bones at module load, independent of any body. No angle is computed.
