# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelSit

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelSit

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelSit #d133d85 Opened the method, standingTransitionsKneelSit.ts, everydayKneel.ts, EVERYDAY_KNEEL.ts, declareEverydayBalance.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template to sit back on the heels. Paths are under `packages/motions/src/`. `internal/standing-transitions/standingTransitionsKneelSit.ts#standingTransitionsKneelSit` adds the heels-seated kneel preset and calls `internal/everyday/everydayKneel.ts#everydayKneel`; the declaration goes to `internal/everyday/EVERYDAY_KNEEL.ts#EVERYDAY_KNEEL` with `internal/everyday/declareEverydayBalance.ts#declareEverydayBalance`. Nothing is solved here: `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` compiles it and `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` computes the posture.
