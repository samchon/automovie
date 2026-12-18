# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.of

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.of

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.of #8d239f8 Opened the method, the of dispatch of prepareHumanOperand.ts, prepareHumanRepeatedStroke.ts, prepareHumanRepeatedArm.ts and prepareHumanRepeatedJoints.ts. -->

Motion primitive for a repeated stroke, in two forms. Given only the props, it returns the declaration `IAutoMovieMotionHumanPartOf` of type `of` and calls nothing. Given an action's context as well, it forwards both to the compiler's own `packages/motions/src/internal/repeat-placement/prepareHumanRepeatedStroke.ts#prepareHumanRepeatedStroke` and computes nothing itself.

The motion compiler expands the repetitions there. Joint strokes go to `packages/motions/src/internal/repeat-placement/prepareHumanRepeatedJoints.ts#prepareHumanRepeatedJoints` and hand strokes to `packages/motions/src/internal/repeat-placement/prepareHumanRepeatedArm.ts#prepareHumanRepeatedArm`; skill variation between cycles and the limb path are solved there. A top-level `orbit` stroke takes the arm path and nothing reads its flexion and abduction shares, so the compiler does not yet move those bones.
