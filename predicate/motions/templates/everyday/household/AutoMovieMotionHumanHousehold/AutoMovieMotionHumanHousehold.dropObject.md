# packages/motions/src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.dropObject

## @evidence ../../../../../../packages/motions/src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.dropObject

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.dropObject #2485883 Read the template, prepareHumanDroppedObject and PROP_DROP. -->

Motion template. `dropObject` returns a prepared-action result from `packages/motions/src/internal/prop-custody/prepareHumanDroppedObject.ts#prepareHumanDroppedObject`: a `custodyLaunch` that inherits the hand's motion at `dropped` and a relaxed `handShape`, on the clock of `packages/motions/src/internal/prop-custody/PROP_DROP.ts#PROP_DROP`. The fall is computed by the compiler.
