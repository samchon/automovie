# packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.base

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.base

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.base #67e9b36 Read the whole method. -->

Motion primitive. It declares the admitted starting bases as an `IAutoMovieMotionHumanBase.IEntryRequirement` with `base`. It calls nothing. `packages/motions/src/internal/motion-compiler/composition/compileMotionEntry.ts#compileMotionEntry` admits it through `packages/motions/src/internal/action-entry/admitHumanEntryRequirement.ts#admitHumanEntryRequirement`, so a performer in a wrong base is refused.
