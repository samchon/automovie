# packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.free

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.free

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.free #21f8c7b Read the whole method. -->

Motion primitive. It declares hands that must be empty and unloaded as a requirement with `free`. It calls nothing. The compiler's `packages/motions/src/internal/action-entry/admitHumanEntryRequirement.ts#admitHumanEntryRequirement` checks each listed hand and refuses an occupied one.
