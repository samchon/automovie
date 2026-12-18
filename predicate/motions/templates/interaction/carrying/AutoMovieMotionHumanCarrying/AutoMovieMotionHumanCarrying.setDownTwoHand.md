# packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.setDownTwoHand

## @evidence ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.setDownTwoHand

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.setDownTwoHand #5f702fc Read the template and prepareHumanTabletopMove in full. -->

Motion template. `setDownTwoHand` returns a prepared-action result through `packages/motions/src/internal/carrying/prepareHumanTabletopMove.ts#prepareHumanTabletopMove` with release on arrival: the prop goes to the given height and both holds end at `arrive`. The caller must give a height that rests the bottom on the support; the template does not compute it.
