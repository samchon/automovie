# packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.sweep

## @evidence ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.sweep

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.sweep #b0d9134 Read the template, prepareHumanSweep and prepareHumanCleaningStroke. -->

Motion template. `sweep` returns a prepared-action result from `packages/motions/src/internal/floor-cleaning/prepareHumanSweep.ts#prepareHumanSweep`, which hands both named grips and the `swept` event to `packages/motions/src/internal/floor-cleaning/prepareHumanCleaningStroke.ts#prepareHumanCleaningStroke`; that declares one `custodyShare` course through the authored poses. Hands are solved by the compiler.
