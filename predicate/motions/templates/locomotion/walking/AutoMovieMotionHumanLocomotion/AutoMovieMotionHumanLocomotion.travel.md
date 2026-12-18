# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.travel

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.travel

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.travel #6dcd2fd Read the method and performWindowedTravel. -->

Motion template. It splits the author's window from the route and declares a `stepLocomote` part from `move` to `hold` with `AutoMovieMotionHumanStep.locomote`. `packages/motions/src/internal/travel-actions/performWindowedTravel.ts#performWindowedTravel` composes it under wait, move and hold phases with the `TRAVEL_STAND_AT_END` cuts. The compiler's `stepLocomote` service computes footfalls and posture.
