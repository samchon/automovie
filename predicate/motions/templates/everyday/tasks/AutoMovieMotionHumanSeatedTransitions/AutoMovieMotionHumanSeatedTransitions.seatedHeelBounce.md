# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce #7099a5a Opened the method, seatedHeelBounce.ts, SEATED_HEEL_BOUNCE.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for heel beats while seated. Paths are under `packages/motions/src/`. `internal/seated-transitions/seatedHeelBounce.ts#seatedHeelBounce` states a paced phase from count and cadence and one `footBounce` operand from `AutoMovieMotionHumanFoot.bounce`, run by `internal/seated-transitions/SEATED_HEEL_BOUNCE.ts#SEATED_HEEL_BOUNCE` (`internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`). The rocking foot is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
