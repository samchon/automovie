# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.release

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.release

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.release #fbabbbb Read the template and prepareHumanLetGo in full. -->

Motion template. `release` returns a prepared-action result from `packages/motions/src/internal/prop-custody/prepareHumanLetGo.ts#prepareHumanLetGo`, which declares a `custodyLaunch` inheriting the hand's motion and, for a held-back prop, a `custodyLoose` with the authored launch speed, on the dominant hand when unnamed. Flight speed and path are computed by the compiler.
