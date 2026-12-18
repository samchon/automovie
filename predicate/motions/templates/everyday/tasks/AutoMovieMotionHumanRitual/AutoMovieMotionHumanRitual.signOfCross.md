# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanRitual.ts#AutoMovieMotionHumanRitual.signOfCross

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanRitual.ts#AutoMovieMotionHumanRitual.signOfCross

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanRitual.ts#AutoMovieMotionHumanRitual.signOfCross #0444dde Opened the method, signOfCross.ts, SIGN_OF_CROSS.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for the sign of the cross, returning a prepared result. Paths are under `packages/motions/src/`. `internal/ritual/signOfCross.ts#signOfCross` declares five phases, aimed by frames from one body site to the next, and one `reachArm` operand with a goal per region, then hands them to the composition `internal/ritual/SIGN_OF_CROSS.ts#SIGN_OF_CROSS`, built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. No pose or time is computed here; the motion compiler times the phases and solves the arm through `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
