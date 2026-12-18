# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.shift

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.shift

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.shift #80ba42b Opened the method, seatedShift.ts, SEATED_SHIFT.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for one shift along a seat. Paths are under `packages/motions/src/`. `internal/seated-transitions/seatedShift.ts#seatedShift` declares a `AutoMovieMotionHumanBase.scoot` operation and, for each second the author leaves out, a `measureScoot` request, then runs `internal/seated-transitions/SEATED_SHIFT.ts#SEATED_SHIFT` (`internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`). The measuring and the motion belong to the compiler, through `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
