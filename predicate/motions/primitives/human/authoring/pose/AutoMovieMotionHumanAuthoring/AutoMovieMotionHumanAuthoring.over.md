# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.ts#AutoMovieMotionHumanAuthoring.over

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.ts#AutoMovieMotionHumanAuthoring.over

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.ts#AutoMovieMotionHumanAuthoring.over #b8e2e30 Opened the method and extendHumanAuthoringContext.ts. -->

Motion primitive stating which parts lie below an operation. For a part it returns `IAutoMovieMotionHumanPartInput`, the same record with `over` set to the given slot numbers. For an action context it returns `IAutoMovieMotionHumanActionContext` from `packages/motions/src/internal/part-composition/extendHumanAuthoringContext.ts#extendHumanAuthoringContext`, a compiler binding kernel that appends the prepared parts to `beneath` and keeps the settlement data with `packages/motions/src/internal/part-composition/preserveHumanSettlement.ts#preserveHumanSettlement`.

Nothing is solved; the compiler reads those layers when it prepares the next operation.
