# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.bring

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.bring

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.bring #7915ff9 Read the template and prepareHumanSiteBring in full. -->

Motion template. `bring` returns a prepared-action result from `packages/motions/src/internal/prop-handling/prepareHumanSiteBring.ts#prepareHumanSiteBring`: each stated hand gets a `reachArm` of its prop's site to the target frame and a custody carry, the approach lasting as long as the farther hand. Poses and times come from the compiler.
