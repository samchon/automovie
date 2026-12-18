# packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.mop

## @evidence ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.mop

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.mop #4d10932 Read the template, prepareHumanMop and prepareHumanCleaningStroke. -->

Motion template. `mop` returns a prepared-action result from `packages/motions/src/internal/floor-cleaning/prepareHumanMop.ts#prepareHumanMop`, using the two-grip course of `packages/motions/src/internal/floor-cleaning/prepareHumanCleaningStroke.ts#prepareHumanCleaningStroke` with `pushed` as the turn. When `approachSeconds` is given it first declares a joint approach to the parked shaft, allowing lean and lowering as recourse.
