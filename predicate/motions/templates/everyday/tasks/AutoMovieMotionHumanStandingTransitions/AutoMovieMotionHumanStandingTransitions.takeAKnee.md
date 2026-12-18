# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.takeAKnee

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.takeAKnee

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.takeAKnee #377d124 Opened the method, standingTransitionsTakeAKnee.ts, everydayKneel.ts, EVERYDAY_KNEEL.ts, declareEverydayBalance.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template to lower onto a knee and stay. Paths are under `packages/motions/src/`. `internal/standing-transitions/standingTransitionsTakeAKnee.ts#standingTransitionsTakeAKnee` overlays the take-a-knee preset on the parameters and calls `internal/everyday/everydayKneel.ts#everydayKneel`, a declaration over `internal/everyday/EVERYDAY_KNEEL.ts#EVERYDAY_KNEEL` with `internal/everyday/declareEverydayBalance.ts#declareEverydayBalance`; `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` builds it and `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` computes the motion.
