# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.exercise

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.exercise

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.exercise #dca3aba Read the whole method and its type guard, which calls no other function, and baseSupport.ts and poseKeysResult.ts. -->

Motion primitive for exercise shapes. It returns one of two declarations: `IAutoMovieMotionHumanPartSupport` with the caller's contacts and keys when supports are given or a key is not stated by joints and lift, else `IAutoMovieMotionHumanPartPoseKeys` in the entry frame with each key rearranged into time, lift, stop and a posture with zero root and no limb goals. The guard `keyed` only inspects the input's shape.

With a context and a clock the method builds that declaration and passes it, with the phases, to the matching compiler kernel, returning its result.

Pose, support height and contacts are computed by the compiler's `packages/motions/src/internal/base/baseSupport.ts#baseSupport` or `packages/motions/src/internal/pose/poseKeysResult.ts#poseKeysResult`.
