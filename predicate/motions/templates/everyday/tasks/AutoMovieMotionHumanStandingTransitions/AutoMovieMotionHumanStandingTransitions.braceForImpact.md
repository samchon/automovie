# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.braceForImpact

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.braceForImpact

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.braceForImpact #d7fc18b Opened the method, standingTransitionsBraceForImpact.ts, everydayBrace.ts, EVERYDAY_BRACE.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for a brace before impact. Paths are under `packages/motions/src/`. `internal/standing-transitions/standingTransitionsBraceForImpact.ts#standingTransitionsBraceForImpact` fixes the kind `impact` and calls `internal/everyday/everydayBrace.ts#everydayBrace`, which declares the two phases and one `brace` operand with its anticipated target and balance for `internal/everyday/EVERYDAY_BRACE.ts#EVERYDAY_BRACE`. `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` compiles it and `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` computes the stance.
