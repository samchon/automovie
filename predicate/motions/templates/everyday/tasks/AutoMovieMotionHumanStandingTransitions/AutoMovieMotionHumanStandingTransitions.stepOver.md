# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.stepOver

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.stepOver

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.stepOver #9fcf45b Opened the method, standingStepOver.ts, STANDING_STEP_OVER.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for stepping over an obstacle. Paths are under `packages/motions/src/`. `internal/standing-transitions/standingStepOver.ts#standingStepOver` states a `stepOver` operand with `AutoMovieMotionHumanStep.over` and phase lengths with `AutoMovieMotionHumanStep.measureOver` as measurement requests, and passes them to `internal/standing-transitions/STANDING_STEP_OVER.ts#STANDING_STEP_OVER`, built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The foot paths and times are computed by the compiler's `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
