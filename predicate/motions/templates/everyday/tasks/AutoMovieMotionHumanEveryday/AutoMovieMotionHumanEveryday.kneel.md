# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.kneel

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.kneel

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.kneel #200a2f1 Opened the method, everydayKneel.ts, EVERYDAY_KNEEL.ts, declareEverydayBalance.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for kneeling. Paths are under `packages/motions/src/`. `internal/everyday/everydayKneel.ts#everydayKneel` asks `AutoMovieMotionHumanBase.prepareKneelTransition` for the declared clock and support operation and adds any hips balance from `internal/everyday/declareEverydayBalance.ts#declareEverydayBalance`, then runs `internal/everyday/EVERYDAY_KNEEL.ts#EVERYDAY_KNEEL` (`internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`). The compiler's `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` computes the knees' descent and rise.
