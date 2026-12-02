# Scene recipes

Compile and play a recipe with the project's installed package versions. Check their public JSDoc for argument names, available roles and defaults. Keep the choices that serve the beat and qualify changes in the delivery view.

## Move a bottle

Place a bottle with a named grip on a support within the performer's reach. Give the same prop subject to the pickup and placement.

In the performer's chain, play `AutoMovieMotionHumanHandling.pickUp` with the prop, grip and hand. Play the walk if the destination requires travel. Append `AutoMovieMotionHumanHandling.putDownPlaying` with the same prop and hand and the destination. Its grasp demand lets the earlier pickup check the placement goal.

In the played intervals, check `gripClosed`, `placed` and `release`. Verify that the hand carries the bottle between grip and placement. Confirm the bottle stays at its destination after release.

Recheck reach, custody and visibility when the performer, support, prop or camera changes. Use the [law route](../laws/declaring.md) when the beat needs a new arrangement of installed parts.
