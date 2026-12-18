# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.routeWithStop

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.routeWithStop

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.routeWithStop #fd08b90 Read the method and performRouteWithStop. -->

Motion template. It composes two legs with a stop between them. It calls `packages/motions/src/internal/travel-actions/performRouteWithStop.ts#performRouteWithStop`, which declares one `travel` with a `pass` at the stop frame for `resume`, on two fixed phases of the author's seconds. One travel means the footfall numbering runs across both legs.
