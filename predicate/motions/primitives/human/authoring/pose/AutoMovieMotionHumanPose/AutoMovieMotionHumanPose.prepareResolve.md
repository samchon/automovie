# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareResolve

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareResolve

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.prepareResolve #6b2844a Opened the method and prepareResolveHumanPosture.ts. -->

Motion primitive preparing a reader from a posture to its shown pose. It binds the performer's body to `packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture.ts#prepareResolveHumanPosture`, a kinematics service of the motion compiler, and returns the pose of each resolution over the caller's base pose.

The service assembles the joints, clamps them to the range of motion and fits the limb and digit goals. The primitive computes nothing.
