# packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.restrain

## @evidence ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.restrain

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.restrain #63df6b6 Read the template and playClinch in full. -->

Motion template. `restrain` returns a prepared-action result from `packages/motions/src/internal/clinch/playClinch.ts#playClinch` with a provisional 3 s hold in place of the grip's default. The caller's other clinch options pass through; the compiler performs the grips.
