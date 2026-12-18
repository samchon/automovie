# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lower

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lower

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lower #e9b62d8 Read the whole method. -->

Motion primitive. It declares lowering until a palm reaches a low point and standing again, as a `lower` part with the instants, goal, hand, strategy and thigh brace. It calls no function. The motion compiler decides how far the trunk and legs fold for that point. The return type is `IAutoMovieMotionHumanPartLower`; `prepareHumanOperand` has no `lower` service yet and refuses it, so this waits for the compiler.
