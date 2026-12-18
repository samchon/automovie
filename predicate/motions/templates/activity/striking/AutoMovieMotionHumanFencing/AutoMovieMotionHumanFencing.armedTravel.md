# packages/motions/src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.armedTravel

## @evidence ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.armedTravel

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.armedTravel #57a793f Opened the method. -->

Motion template for crossing the stage with a weapon in hand. Paths are under `packages/motions/src/`. It returns `templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.travel` unchanged; the `prop` it requires states that a hand already holds the weapon, and the held prop travels with that hand.

The route and the gait are computed by the compiler's travel services.
