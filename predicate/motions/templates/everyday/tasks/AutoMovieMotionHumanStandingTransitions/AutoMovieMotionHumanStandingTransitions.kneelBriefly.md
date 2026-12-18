# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelBriefly

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelBriefly

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.kneelBriefly #9e42090 Opened the method, standingTransitionsKneelBriefly.ts, everydayKneel.ts, EVERYDAY_KNEEL.ts, declareEverydayBalance.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template to kneel for a second and rise. Paths are under `packages/motions/src/`. `internal/standing-transitions/standingTransitionsKneelBriefly.ts#standingTransitionsKneelBriefly` lays the brief-kneel preset over the parameters and reuses `internal/everyday/everydayKneel.ts#everydayKneel`, which only declares operations for `internal/everyday/EVERYDAY_KNEEL.ts#EVERYDAY_KNEEL` and `internal/everyday/declareEverydayBalance.ts#declareEverydayBalance`. The compiled composition (`internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`) computes the kneel in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
