# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.takeFromCarrier

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.takeFromCarrier

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.takeFromCarrier #05e1f0c Read the template, prepareHumanPickUp and CARRIER_PICKUP_CUTS. -->

Motion template. `takeFromCarrier` returns a prepared-action result from the same pickup declaration, `packages/motions/src/internal/pickup/prepareHumanPickUp.ts#prepareHumanPickUp`, with `packages/motions/src/internal/pickup/CARRIER_PICKUP_CUTS.ts#CARRIER_PICKUP_CUTS` so the grip survives from `gripClosed`. It differs from `pickUp` only in that cut table.
