# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.laugh

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.laugh

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.laugh #395cb81 Opened the method, planHumanLaugh.ts, compileVocalEffort.ts and prepareBuiltinMotion.ts. -->

Motion template for laughing. Paths are under `packages/motions/src/`. The method forwards to `internal/human-expression/planHumanLaugh.ts#planHumanLaugh`, a constant made once by `internal/human-expression/compileVocalEffort.ts#compileVocalEffort` from a head pose and six jaw, chest and shoulder pulses written as parameters. That helper states the sequence phases and the composition through `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`, and only reads the occurrence's hold. The pulses and the pose are computed by the compiler in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
