# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.give

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.give

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.give #7b2618a Opened contact-response/give.ts, GIVE.ts and its range constants. -->

Template composition of giving way at a contact, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>` from `packages/motions/src/internal/human-reaction/contact-response/give.ts#give`. From the authored part, way, intensity and target it declares either a `trunkLean` with hips shift, or a `lookTilt` of the head, chosen by side through a `sided` rule when a target is named; the target is framed by `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.of`. Three range lengths form the clock.

`packages/motions/src/internal/human-reaction/contact-response/give/GIVE.ts#GIVE` is the composition, built by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The compiler reads the ranges, picks the side and computes the pose in `packages/motions/src/internal/gaze/prepareHumanLookTilt.ts#prepareHumanLookTilt` or `packages/motions/src/internal/trunk-authoring/prepareAuthoredHumanTrunkLean.ts#prepareAuthoredHumanTrunkLean`.
