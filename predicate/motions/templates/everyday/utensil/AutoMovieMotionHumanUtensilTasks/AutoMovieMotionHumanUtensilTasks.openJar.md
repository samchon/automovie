# packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openJar

## @evidence ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openJar

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.openJar #6b041d6 Read the template, prepareHumanJarOpening and prepareHumanHeldClosure. -->

Motion template. `openJar` returns a prepared-action result from `packages/motions/src/internal/container-opening/prepareHumanJarOpening.ts#prepareHumanJarOpening`, which passes jar and lid to `packages/motions/src/internal/container-opening/prepareHumanHeldClosure.ts#prepareHumanHeldClosure`: the jar is carried still and the lid moves to the loosened then lifted pose.
