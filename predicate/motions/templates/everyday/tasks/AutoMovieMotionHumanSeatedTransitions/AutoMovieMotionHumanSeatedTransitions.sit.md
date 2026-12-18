# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.sit

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.sit

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.sit #2472c2a Opened the method, everydaySit.ts, EVERYDAY_SIT.ts, declareEverydayBalance.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template lowering the performer onto a seat. Paths are under `packages/motions/src/`. It returns the result of `internal/everyday/everydaySit.ts#everydaySit`: the seating clock and operation of `AutoMovieMotionHumanBase.prepareSeating` with `internal/everyday/declareEverydayBalance.ts#declareEverydayBalance`, declared into `internal/everyday/EVERYDAY_SIT.ts#EVERYDAY_SIT` (built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`). The descent is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
