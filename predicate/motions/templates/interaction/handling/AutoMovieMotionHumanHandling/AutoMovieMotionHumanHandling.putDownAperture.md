# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownAperture

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownAperture

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDownAperture #c914b09 Read the template and prepareHumanPutDownAperture in full. -->

Motion template. `putDownAperture` returns a prepared-action result from `packages/motions/src/internal/put-down/prepareHumanPutDownAperture.ts#prepareHumanPutDownAperture`: the approach, aperture and insertion sites become named stops on a `custodyPlace` into the seat, each phase an aimed travel between consecutive sites. The compiler computes the path through them.
