# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.support

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.support

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.support #0d0f5b8 Read the method and both overloads. -->

Motion primitive. It declares that any body parts bear the body over their windows. Whether `props` has `stances` selects between the `stanceSupport` and `support` tags; the props are returned unchanged. It calls nothing. Balance and limb solutions are the motion compiler's: `packages/motions/src/internal/base/baseSupport.ts#baseSupport` takes `IAutoMovieMotionHumanPartSupport` or `IAutoMovieMotionHumanPartStanceSupport`.
