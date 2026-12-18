# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.thread

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.thread

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.thread #1d28556 Read the function and prepareHumanReachThread. -->

Motion primitive. It declares passing a limb through a garment opening, or taking it back out, as a `reachThread` part. It states only the limb, garment, opening, direction, holding hand and instants. `packages/motions/src/internal/action-preparation/prepareHumanReachThread.ts#prepareHumanReachThread` checks the instant order and fits the pass for sleeves, legs, socks, gloves and collars.
