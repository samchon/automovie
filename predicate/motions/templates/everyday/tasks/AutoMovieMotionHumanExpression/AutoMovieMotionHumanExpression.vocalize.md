# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.vocalize

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.vocalize

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.vocalize #f8ac375 Opened the method, planHumanVocalize.ts, VOCAL_PROGRAMS.ts, compileVocalEffort.ts and prepareBuiltinMotion.ts. -->

Motion template for a scream or a shout. Paths are under `packages/motions/src/`. The method forwards to `internal/human-expression/planHumanVocalize.ts#planHumanVocalize`, which selects the kind's constant in `internal/human-expression/VOCAL_PROGRAMS.ts#VOCAL_PROGRAMS` and passes the caller's hold. Each is made once by `internal/human-expression/compileVocalEffort.ts#compileVocalEffort`, which declares the jaw and upper-body pose and its phases for the composition of `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The pose over time is computed by the compiler in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
