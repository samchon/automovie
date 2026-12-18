# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.crouch

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.crouch

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.crouch #d338e9d Opened the method, everydayCrouch.ts, EVERYDAY_CROUCH.ts, declareEverydayBalance.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for crouching in place. Paths are under `packages/motions/src/`. `internal/everyday/everydayCrouch.ts#everydayCrouch` states a descent duration scaled by hip height, a `stand` operand, a `trunkCrouch` with the depth's knee angle and incline, two palm bearings and `internal/everyday/declareEverydayBalance.ts#declareEverydayBalance` for `internal/everyday/EVERYDAY_CROUCH.ts#EVERYDAY_CROUCH` (`internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`). The compiler's `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` computes joints, heel rise and support.
