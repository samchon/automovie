# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.leg

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.leg

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.leg #885d8d5 Read the function and reachLeg. -->

Motion primitive. It declares a leg moved through stages while the other stands, as a `reachLeg` part with the knee's bend and instants. It solves nothing. `packages/motions/src/internal/reach/reachLeg.ts#reachLeg` refuses a leg that bears the only support, checks a fold angle and plans the limb's path.
