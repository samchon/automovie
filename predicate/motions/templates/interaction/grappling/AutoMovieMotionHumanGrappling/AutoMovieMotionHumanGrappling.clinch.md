# packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.clinch

## @evidence ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.clinch

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.clinch #d45fbdb Read the template and playClinch in full. -->

Motion template. `clinch` returns a prepared-action result from `packages/motions/src/internal/clinch/playClinch.ts#playClinch`, which declares approach, held grip and release phases with two Grip operands on the partner's sites, an optional `AutoMovieMotionHumanForce.enter` under the partner and an optional balance keep. Approach time is the longer of the two arms' declared reaches, resolved by the compiler.
