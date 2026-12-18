# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.pushPull

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.pushPull

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.pushPull #930e039 Read the template, prepareHumanLoadPress, prepareHumanLoadTravel and LOAD_NEWTONS. -->

Motion template. `pushPull` returns a prepared-action result from `packages/motions/src/internal/push-pull/prepareHumanLoadPress.ts#prepareHumanLoadPress` when the load stays put, or from `packages/motions/src/internal/push-pull/prepareHumanLoadTravel.ts#prepareHumanLoadTravel` when it moves. Both declare a `custodyPush` with the force of `packages/motions/src/internal/push-pull/LOAD_NEWTONS.ts#LOAD_NEWTONS` (Lett and McGill 2006); lean, pace and contacts are compiled.
