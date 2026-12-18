# packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.wrenchTurn

## @evidence ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.wrenchTurn

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.wrenchTurn #228c1c6 Read the template, prepareHumanWrenchTurn and WRENCH_TURN. -->

Motion template. `wrenchTurn` returns a prepared-action result from `packages/motions/src/internal/workshop-actions/prepareHumanWrenchTurn.ts#prepareHumanWrenchTurn`: a `custodyMove` of the held wrench through the authored via and turned poses, in the two-length shell `packages/motions/src/internal/workshop-actions/WRENCH_TURN.ts#WRENCH_TURN`. It turns no fastener itself.
