# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareHips

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareHips

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareHips #a7672ae Opened the method, prepareHipJoints.ts and humanPostureHeading.ts. -->

Motion primitive preparing a reader of the two hip joints of a posture. It binds the body to `packages/motions/src/internal/rider-placement/equestrian/prepareHipJoints.ts#prepareHipJoints`, a kinematics service of the motion compiler, and gives it the posture's root, the rotation of `packages/motions/src/internal/body-kinematics/humanPostureHeading.ts#humanPostureHeading` and the pelvis joint.

Posing the thigh bones is the service's work; the primitive only composes the two calls and computes nothing.
