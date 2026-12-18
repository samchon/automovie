# packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.crankJack

## @evidence ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.crankJack

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.crankJack #bcb4aa4 Read the template, prepareHumanCrankJack and JACK_CRANK. -->

Motion template. `crankJack` returns a prepared-action result from `packages/motions/src/internal/workshop-actions/prepareHumanCrankJack.ts#prepareHumanCrankJack`: a `gripDrive` of the jack handle by the named hand through the authored turn angle, shelled by `packages/motions/src/internal/workshop-actions/JACK_CRANK.ts#JACK_CRANK`. Hinge and follower travel are resolved by the compiler.
