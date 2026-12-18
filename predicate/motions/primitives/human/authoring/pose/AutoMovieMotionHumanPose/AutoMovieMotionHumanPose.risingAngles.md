# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.risingAngles

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.risingAngles

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.risingAngles #3017413 Opened the method, GET_UP_POSES, LIE_DOWN_POSES, the table helpers keyed and pose, and HumanHandShape. -->

Motion primitive exposing action data as `Record<IAutoMovieMotionHumanGetUp.Stage, IAutoMovieMotionHumanJoints.Angles>`. It returns fresh `structuredClone` copies of the six rising postures in `packages/motions/src/internal/floor-support/recovery/GET_UP_POSES.ts#GET_UP_POSES`.

Those tables are fixed module data: `packages/motions/src/internal/floor-support/recovery/get-up-poses/keyed.ts#keyed` and `packages/motions/src/internal/floor-support/recovery/lie-down-poses/pose.ts#pose` arrange authored numbers beside `packages/motions/src/internal/hand-kinematics/presets/HumanHandShape.ts#HumanHandShape`; `prone` and `quadruped` come from `LIE_DOWN_POSES`. Nothing depends on a body or scene; get-up operations of the compiler read the angles.
