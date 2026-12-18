# packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.held

## @evidence ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.held

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.held #a4f7b55 Read the template and playHostageHeld in full. -->

Motion template. `held` returns a prepared-action result from `packages/motions/src/internal/hostage/playHostageHeld.ts#playHostageHeld`: the hostage waits for the holder's `held` instant, keeps with `AutoMovieMotionHumanStep.follow` until `loosed`, and settles for 0.5 s. No posture or path is calculated here.
