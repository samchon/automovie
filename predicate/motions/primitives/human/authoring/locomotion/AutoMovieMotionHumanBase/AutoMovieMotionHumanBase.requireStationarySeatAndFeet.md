# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.requireStationarySeatAndFeet

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.requireStationarySeatAndFeet

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.requireStationarySeatAndFeet #cb4d0e8 Read the method and entered. -->

Motion primitive. It declares a held seat that also requires resting planted feet: the requirement `base: "seated"` with `stationary: true`, passed to `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.entered`. The check against the actual supports, and the refusal when one is absent or moves, are the motion compiler's (`compileMotionEntry`). It returns `IAutoMovieMotionHumanPartEntered`.
