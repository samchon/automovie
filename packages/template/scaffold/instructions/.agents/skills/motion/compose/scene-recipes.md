# Scene recipes

Use the [carton exchange](ordinary-prop-exchange.md) to stage and verify a handoff across a counter.

Compile and play a recipe with the project's installed package versions. Check their public JSDoc for argument names, available roles and defaults. Keep the choices that serve the beat and qualify changes in the delivery view.

## Move a bottle

Place a bottle with a named grip on a support within the performer's reach. Give the same prop subject to the pickup and placement.

In the performer's chain, play `AutoMovieMotionHumanHandling.pickUp` with the prop, grip and hand. Play the walk if the destination requires travel. Append `AutoMovieMotionHumanHandling.putDownPlaying` with the same prop and hand and the destination. Its grasp demand lets the earlier pickup check the placement goal.

In the played intervals, check `gripClosed`, `placed` and `release`. Verify that the hand carries the bottle between grip and placement. Confirm the bottle stays at its destination after release.

Recheck reach, custody and visibility when the performer, support, prop or camera changes.

## Press a bell and leave

<!-- @reference `AutoMovieMotionHumanAuthoring` documents a doorbell reach using an entered base and a timed index-tip goal. `AutoMovieMotionHumanHand.press` documents button travel and the `pressed` event. -->

Use a gait template to approach a reachable mark. If the installed templates lack the index-tip press the beat needs, [author that interval](../laws/declaring.md#preparing-with-commands). Play it between approach and departure. Use the `AutoMovieMotionHumanAuthoring` doorbell example to find the phase, base and reach commands.

Play both joins. Check that the entering support holds through contact and release, and that the departing gait continues from the displayed posture. If the button must visibly move, check the `drive` and `pressed` contracts on `AutoMovieMotionHumanHand.press`. Time the bell cue from the action that actually triggers it.

## Tilt the head while walking

Play `AutoMovieMotionHumanGait.walk`. Use `over` to play `AutoMovieMotionHumanEveryday.headTilt` on its yielded head channel. Inspect the gait and head movement together and check that the head movement reads in the delivery camera. If the beat depends on a visible eyeline, use a supported gaze action or layer.
