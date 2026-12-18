# packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.vacuum

## @evidence ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.vacuum

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.vacuum #622dff0 Read the template, prepareHumanVacuum and prepareHumanCleaningStroke. -->

Motion template. `vacuum` returns a prepared-action result from `packages/motions/src/internal/floor-cleaning/prepareHumanVacuum.ts#prepareHumanVacuum`, a one-hand stroke ending at `forward` then `recovered`, declared by `packages/motions/src/internal/floor-cleaning/prepareHumanCleaningStroke.ts#prepareHumanCleaningStroke`. The authored head poses are the only geometry; arm motion is compiled.
