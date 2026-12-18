# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUp

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUp

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUp #921543a Read the template and prepareHumanPickUp in full. -->

Motion template. `pickUp` returns a prepared-action result from `packages/motions/src/internal/pickup/prepareHumanPickUp.ts#prepareHumanPickUp`, which declares reach, grip load, lift-off and carry phases and a `gripOn` operand on the handle, choosing the dominant hand when none is given and a 0.1 m lift by default. The compiler computes reach times, grip and lift.
