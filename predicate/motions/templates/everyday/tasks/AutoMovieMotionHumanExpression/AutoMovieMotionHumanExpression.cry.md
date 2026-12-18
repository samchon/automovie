# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.cry

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.cry

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.cry #40a5500 Opened the method, coveredSob.ts, COVERED_SOB.ts and prepareBuiltinMotion.ts. -->

Motion template for sobbing behind a palm. Paths are under `packages/motions/src/`. The method forwards to `internal/human-expression/coveredSob.ts#coveredSob`, which states a face reach of the right palm on the cheek with `AutoMovieMotionHumanReach.face` and runs `internal/human-expression/COVERED_SOB.ts#COVERED_SOB`. That constant composition is built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` from stated phases, an eight-stroke chest and shoulder repeat and the reach. `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` computes the strokes and the contact.
