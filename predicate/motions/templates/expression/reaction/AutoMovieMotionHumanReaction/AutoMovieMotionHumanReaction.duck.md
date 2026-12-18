# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.duck

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.duck

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.duck #d4be1db Opened everyday/everydayCrouch.ts, EVERYDAY_CROUCH.ts, the crouch constants, AutoMovieMotionHumanEveryday.crouch and declareEverydayBalance.ts. -->

Template that forwards to `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.crouch` with the literal depth `partial` and a hold of 0.3 seconds, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. That crouch is `packages/motions/src/internal/everyday/everydayCrouch.ts#everydayCrouch`, which declares a `stand`, a `trunkCrouch`, optional balance from `packages/motions/src/internal/everyday/declareEverydayBalance.ts#declareEverydayBalance`, two `bearingBear` hands and a height-scaled descent, and runs `packages/motions/src/internal/everyday/EVERYDAY_CROUCH.ts#EVERYDAY_CROUCH`.

`packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` builds it once. Scaled durations, knee-given depth and the hand bearing are computed by the compiler in `measurePhaseLength`, `packages/motions/src/internal/trunk-crouch/prepareAuthoredHumanTrunkCrouch.ts#prepareAuthoredHumanTrunkCrouch` and `packages/motions/src/internal/bearing/bearingBear.ts#bearingBear`.
