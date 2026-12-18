# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.bearing

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.bearing

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.bearing #e6c67e1 Opened the method, humanCarriedBearing.ts, declareHumanCarriedClock.ts, declareHumanCarriedWeight.ts and HUMAN_CARRIED_BEARING.ts. -->

Motion primitive for carrying another person. It returns the result of `packages/motions/src/internal/assisted-transitions/humanCarriedBearing.ts#humanCarriedBearing`: from the carry's name and an optional second helper it picks the couple role, states the clock through `packages/motions/src/internal/assisted-transitions/declareHumanCarriedClock.ts#declareHumanCarriedClock` and the hold through `packages/motions/src/internal/assisted-transitions/declareHumanCarriedWeight.ts#declareHumanCarriedWeight`, and runs `packages/motions/src/internal/assisted-transitions/HUMAN_CARRIED_BEARING.ts#HUMAN_CARRIED_BEARING` over the bearer's own motion. The choice uses only parameters. Bearing the load, posing the arms and the partner's place are the compiler's, and its `bearPerson` operation does not exist yet.
