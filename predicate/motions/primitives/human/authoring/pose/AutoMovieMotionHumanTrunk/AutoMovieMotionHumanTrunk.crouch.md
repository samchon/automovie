# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.crouch

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.crouch

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.crouch #0b4589f Read the whole function, which calls nothing, and prepareAuthoredHumanTrunkCrouch.ts. -->

Motion primitive. With an action context it returns the result of `prepareAuthoredHumanTrunkCrouch`; without one it returns the declaration `IAutoMovieMotionHumanPartTrunkCrouch` (`{ type: "trunkCrouch", props }`) with the depth as knee flexion or metres, the trunk inclination and the planted legs unchanged; no call and no arithmetic.

Turning a knee flexion into a pelvis height for this body and keeping the legs within range is computed by the compiler's `packages/motions/src/internal/trunk-crouch/prepareAuthoredHumanTrunkCrouch.ts#prepareAuthoredHumanTrunkCrouch`.
