# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.drawFromCarrier

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.drawFromCarrier

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.drawFromCarrier #6978f23 Read the template and prepareHumanCarrierDraw in full. -->

Motion template. `drawFromCarrier` returns a prepared-action result from `packages/motions/src/internal/carrier-draw/prepareHumanCarrierDraw.ts#prepareHumanCarrierDraw`: one aimed phase from the carrier's point to its aperture and a `custodyMove` to that frame, ending at `drawn`. The path and its duration are the compiler's.
