# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBalanceWalk.ts#AutoMovieMotionHumanBalanceWalk.lineWalk

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBalanceWalk.ts#AutoMovieMotionHumanBalanceWalk.lineWalk

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBalanceWalk.ts#AutoMovieMotionHumanBalanceWalk.lineWalk #80628fa Read the method and the lineWalk helper. -->

Motion template for a beam or a line. `packages/motions/src/internal/balance-walking/lineWalk.ts#lineWalk` states each footprint as an offset in the prop's own frame, then declares either `AutoMovieMotionHumanBase.footwork` for stepping or `AutoMovieMotionHumanBase.support` for keyed corrections, plus `AutoMovieMotionHumanCustody.prepareCarry` for a held pole. Phases are the authored ones. It returns the prepared result of `performLayered`; the compiler computes balance, swing and contact.
