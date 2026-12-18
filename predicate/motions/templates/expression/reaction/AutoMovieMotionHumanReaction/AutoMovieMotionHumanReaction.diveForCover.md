# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.diveForCover

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.diveForCover

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.diveForCover #6b2e279 Opened floor/floorLieDown.ts, prepareFloorBase.ts, AutoMovieMotionHumanFloor.lieDown, AutoMovieMotionHumanBase.lieDown and baseLieDown.ts. -->

Template that forwards to `packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieDown` with the literal position `prone` and a three-second hold, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. That lie-down is `packages/motions/src/internal/floor/floorLieDown.ts#floorLieDown`, which picks the route of floor postures, states range lengths and settled hold and declares the base with `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieDown`.

The action it runs comes from `packages/motions/src/internal/floor/prepareFloorBase.ts#prepareFloorBase`, built by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The descent, floor support and posture fit are computed by the compiler's `packages/motions/src/internal/base/baseLieDown.ts#baseLieDown`.
