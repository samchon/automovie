# packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.bear

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.bear

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.bear #c6be991 Read the whole method. -->

Motion primitive. It declares a body part carrying weight on a surface as an `IAutoMovieMotionHumanPartBearingBear` holding the part, surface, window, replaced supports and load. It calls nothing. The compiler's `packages/motions/src/internal/bearing/bearingBear.ts#bearingBear` records the bearing contact and load over the window. It moves a limb only when the part is a hand, a held prop or a foot, through `reachArm` or `reachLeg`; any other part bears wherever the rest of the act puts it.
