# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.borne

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.borne

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.borne #71d06f5 Opened the method, humanCarriedBorne.ts, declareHumanCarriedClock.ts, declareHumanCarriedWeight.ts and HUMAN_CARRIED_BORNE.ts. -->

Motion primitive for being carried. It returns the prepared result of `packages/motions/src/internal/assisted-transitions/humanCarriedBorne.ts#humanCarriedBorne`, which declares the lift, hold and set-down with `packages/motions/src/internal/assisted-transitions/declareHumanCarriedClock.ts#declareHumanCarriedClock` and the bearer relation with `packages/motions/src/internal/assisted-transitions/declareHumanCarriedWeight.ts#declareHumanCarriedWeight`, then hands them to `packages/motions/src/internal/assisted-transitions/HUMAN_CARRIED_BORNE.ts#HUMAN_CARRIED_BORNE`. No position or weight is computed here. The declared part is `bearPerson`, for which the compiler has no case yet, so today the carry itself is refused as an operation without a service.
