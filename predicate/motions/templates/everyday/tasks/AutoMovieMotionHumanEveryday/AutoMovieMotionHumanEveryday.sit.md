# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.sit

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.sit

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.sit #03df021 Opened the method, everydaySit.ts, EVERYDAY_SIT.ts, declareEverydayBalance.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for sitting down. Paths are under `packages/motions/src/`. `internal/everyday/everydaySit.ts#everydaySit` takes the clock and seating operation from `AutoMovieMotionHumanBase.prepareSeating`, adds `internal/everyday/declareEverydayBalance.ts#declareEverydayBalance` until seat contact and hands them to `internal/everyday/EVERYDAY_SIT.ts#EVERYDAY_SIT`, built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The descent onto the seat is computed in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
