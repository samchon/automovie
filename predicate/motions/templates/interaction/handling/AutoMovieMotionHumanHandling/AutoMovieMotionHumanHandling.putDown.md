# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDown

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDown

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDown #71da27b Read the template and prepareHumanPutDown in full. -->

Motion template. `putDown` returns a prepared-action result from `packages/motions/src/internal/put-down/prepareHumanPutDown.ts#prepareHumanPutDown`, which names the destination as a worn bone, another prop's socket or a world rest (any heading when no yaw is given) and declares a `custodyPlace` over carry, grip opening and release. Destination frames are stated, not solved.
